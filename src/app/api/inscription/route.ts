import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isSupabaseConfigured } from "@/lib/env";
import { uploadCandidatePhoto, removeCandidatePhotoFile } from "@/lib/photos";
import { computeAge, slugify } from "@/lib/format";

export const runtime = "nodejs";

const MAX_PHOTOS = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72),
  first_name: z.string().trim().min(1, "Le prénom est requis.").max(80),
  last_name: z.string().trim().min(1, "Le nom est requis.").max(80),
  display_name: z.string().trim().min(2, "Le nom affiché est requis.").max(60),
  city: z.string().trim().min(1, "La ville est requise.").max(80),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de naissance invalide."),
  phone: z.string().trim().min(6, "Numéro de téléphone invalide.").max(30),
  height_cm: z.string().trim().max(10),
  instagram: z.string().trim().max(80),
  bio: z
    .string()
    .trim()
    .min(40, "La présentation doit contenir au moins 40 caractères.")
    .max(1200),
  motivation: z.string().trim().max(2000),
  consent: z.string(),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !env.serviceRoleKey) {
    return NextResponse.json(
      { error: "La plateforme n'est pas encore configurée." },
      { status: 503 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    display_name: String(formData.get("display_name") ?? ""),
    city: String(formData.get("city") ?? ""),
    birth_date: String(formData.get("birth_date") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    height_cm: String(formData.get("height_cm") ?? ""),
    instagram: String(formData.get("instagram") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    motivation: String(formData.get("motivation") ?? ""),
    consent: String(formData.get("consent") ?? ""),
  };

  if (raw.consent !== "true") {
    return NextResponse.json(
      { error: "Vous devez accepter le règlement et la publication éventuelle de vos photos." },
      { status: 400 },
    );
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }
  const data = parsed.data;

  const age = computeAge(data.birth_date);
  if (age === null) {
    return NextResponse.json({ error: "Date de naissance invalide." }, { status: 400 });
  }
  if (age < 18) {
    return NextResponse.json(
      { error: "La candidature est réservée aux personnes majeures." },
      { status: 422 },
    );
  }

  let height: number | null = null;
  if (data.height_cm) {
    height = Number.parseInt(data.height_cm, 10);
    if (!Number.isFinite(height) || height < 120 || height > 220) {
      return NextResponse.json({ error: "Taille invalide (120 à 220 cm)." }, { status: 400 });
    }
  }

  const files = formData
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "Ajoutez au moins une photo." }, { status: 400 });
  }
  if (files.length > MAX_PHOTOS) {
    return NextResponse.json(
      { error: `Vous pouvez ajouter au maximum ${MAX_PHOTOS} photos.` },
      { status: 400 },
    );
  }
  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Formats acceptés : JPEG, PNG ou WebP." },
        { status: 400 },
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "Chaque photo doit peser moins de 5 Mo." },
        { status: 400 },
      );
    }
  }

  const admin = createAdminClient();

  const { data: settingsRow } = await admin
    .from("settings")
    .select("value")
    .eq("key", "inscriptions_open")
    .maybeSingle();

  if (settingsRow && settingsRow.value === false) {
    return NextResponse.json({ error: "Les inscriptions sont closes." }, { status: 403 });
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
    user_metadata: { full_name: `${data.first_name} ${data.last_name}` },
  });

  if (createError || !created.user) {
    const alreadyExists = createError?.message?.toLowerCase().includes("already");
    return NextResponse.json(
      {
        error: alreadyExists
          ? "Un compte existe déjà avec cette adresse e-mail."
          : "Impossible de créer le compte. Vérifiez vos informations.",
      },
      { status: alreadyExists ? 409 : 500 },
    );
  }

  const userId = created.user.id;
  const uploadedPaths: string[] = [];

  try {
    const slugBase = slugify(data.display_name) || "candidate";
    const slug = `${slugBase}-${crypto.randomUUID().slice(0, 4)}`;

    const { data: candidate, error: candidateError } = await admin
      .from("candidates")
      .insert({
        user_id: userId,
        slug,
        display_name: data.display_name,
        city: data.city,
        age,
        bio: data.bio,
        height_cm: height,
        status: "submitted",
      })
      .select("id")
      .single();

    if (candidateError || !candidate) {
      throw new Error(candidateError?.message ?? "Candidature non enregistrée.");
    }

    const { error: detailsError } = await admin.from("candidate_details").insert({
      candidate_id: candidate.id,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone,
      birth_date: data.birth_date,
      address: "",
      instagram: data.instagram,
      motivation: data.motivation,
    });

    if (detailsError) throw new Error(detailsError.message);

    for (const [index, file] of files.entries()) {
      const path = await uploadCandidatePhoto(candidate.id, file);
      uploadedPaths.push(path);

      const { error: photoError } = await admin.from("candidate_photos").insert({
        candidate_id: candidate.id,
        storage_path: path,
        position: index,
      });

      if (photoError) throw new Error(photoError.message);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "[inscription] échec de l'enregistrement :",
      error instanceof Error ? error.message : error,
    );
    await Promise.all(uploadedPaths.map((path) => removeCandidatePhotoFile(path).catch(() => null)));
    await admin.auth.admin.deleteUser(userId).catch(() => null);
    return NextResponse.json(
      { error: "L'inscription a échoué. Veuillez réessayer." },
      { status: 500 },
    );
  }
}
