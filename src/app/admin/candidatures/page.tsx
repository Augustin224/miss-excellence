import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSignedPhotoUrls } from "@/lib/photos";
import { formatDateFr, initials } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import type { CandidatePhoto, CandidateStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Candidatures" };

type TabKey = "submitted" | "approved" | "rejected" | "all";

const tabs: { key: TabKey; label: string }[] = [
  { key: "submitted", label: "À examiner" },
  { key: "approved", label: "Publiées" },
  { key: "rejected", label: "Non retenues" },
  { key: "all", label: "Toutes" },
];

interface Row {
  id: string;
  display_name: string;
  city: string;
  created_at: string;
  status: CandidateStatus;
  candidate_details:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
}

function legalName(row: Row) {
  const details = Array.isArray(row.candidate_details)
    ? row.candidate_details[0]
    : row.candidate_details;
  if (!details) return null;
  return `${details.first_name} ${details.last_name}`.trim();
}

export default async function AdminCandidaturesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawStatus = typeof params.status === "string" ? params.status : "submitted";
  const status: TabKey = tabs.some((tab) => tab.key === rawStatus)
    ? (rawStatus as TabKey)
    : "submitted";

  const supabase = await createClient();

  let listQuery = supabase
    .from("candidates")
    .select(
      "id, display_name, city, created_at, status, candidate_details(first_name, last_name)",
    )
    .order("created_at", { ascending: false });

  if (status !== "all") {
    listQuery = listQuery.eq("status", status);
  }

  const [listRes, submittedCount, approvedCount, rejectedCount] = await Promise.all([
    listQuery,
    supabase
      .from("candidates")
      .select("id", { count: "exact", head: true })
      .eq("status", "submitted"),
    supabase
      .from("candidates")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
    supabase
      .from("candidates")
      .select("id", { count: "exact", head: true })
      .eq("status", "rejected"),
  ]);

  const rows = (listRes.data ?? []) as unknown as Row[];
  const counts: Record<TabKey, number> = {
    submitted: submittedCount.count ?? 0,
    approved: approvedCount.count ?? 0,
    rejected: rejectedCount.count ?? 0,
    all: (submittedCount.count ?? 0) + (approvedCount.count ?? 0) + (rejectedCount.count ?? 0),
  };

  let photosByCandidate = new Map<string, string>();
  if (rows.length > 0) {
    const { data: photoRows } = await supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .in(
        "candidate_id",
        rows.map((row) => row.id),
      )
      .order("position", { ascending: true });
    const photos = (photoRows ?? []) as CandidatePhoto[];
    const urlMap = await getSignedPhotoUrls(photos.map((photo) => photo.storage_path));
    photosByCandidate = photos.reduce((map, photo) => {
      if (!map.has(photo.candidate_id)) {
        const url = urlMap.get(photo.storage_path);
        if (url) map.set(photo.candidate_id, url);
      }
      return map;
    }, new Map<string, string>());
  }

  return (
    <div>
      <header>
        <p className="eyebrow">Dossiers reçus</p>
        <h1 className="mt-2 font-serif text-4xl">Candidatures</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Examinez chaque dossier, validez la publication ou motivez un refus.
        </p>
      </header>

      <nav className="mt-7 flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = tab.key === status;
          return (
            <Link
              key={tab.key}
              href={`/admin/candidatures?status=${tab.key}`}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                active
                  ? "border-bordeaux bg-gold text-[#0a0806]"
                  : "border-sand bg-cream text-ink-soft hover:border-ink/25 hover:text-ink"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 text-[0.68rem] font-semibold ${
                  active ? "bg-black/10 text-[#0a0806]" : "bg-cream text-ink-muted"
                }`}
              >
                {counts[tab.key]}
              </span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Aucune candidature dans cette catégorie"
            description="Les nouveaux dossiers déposés par les candidates apparaîtront ici pour examen."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {rows.map((row) => {
            const photo = photosByCandidate.get(row.id);
            const name = legalName(row);
            return (
              <Link
                key={row.id}
                href={`/admin/candidatures/${row.id}`}
                className="card flex items-center gap-4 px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-soft sm:gap-5 sm:px-5 sm:py-4"
              >
                <span className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream sm:h-16 sm:w-14">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,#f4efe6,#e8e0d2)] font-serif text-lg text-gold">
                      {initials(row.display_name)}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-serif text-xl leading-tight">
                      {row.display_name}
                    </span>
                    <StatusBadge status={row.status} />
                  </span>
                  <span className="mt-1 block truncate text-sm text-ink-muted">
                    {name ? `${name} · ` : ""}
                    {row.city || "Ville non renseignée"} · déposée le{" "}
                    {formatDateFr(row.created_at)}
                  </span>
                </span>

                <span className="hidden shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-bordeaux sm:inline">
                  Ouvrir →
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
