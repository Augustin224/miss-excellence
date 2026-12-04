"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChatIcon, CloseIcon, CrownIcon, SendIcon, WhatsAppIcon } from "@/components/icons";

const WHATSAPP_URL =
  "https://wa.me/224627088168?text=" +
  encodeURIComponent("Bonjour, j'ai une question sur Miss Guinée-Ghana 2026.");

type Reply = {
  text: string;
  link?: { href: string; label: string };
};

type Message = Reply & {
  role: "bot" | "user";
};

type Rule = {
  keywords: string[];
  answer: Reply;
};

const rules: Rule[] = [
  {
    keywords: ["vision", "objectif", "pourquoi ce concours", "but du concours"],
    answer: {
      text: "Le concours veut révéler les talents des étudiantes guinéennes du Ghana, renforcer les liens entre la Guinée et le Ghana et offrir une scène d'expression à la jeunesse. L'édition 2025 a réuni finalistes et lauréates lors d'une soirée de gala à Accra.",
      link: { href: "/evenement", label: "Découvrir notre vision" },
    },
  },
  {
    keywords: ["finale", "couronnement", "gala"],
    answer: {
      text: "La finale est une soirée de gala au GNAT HALL, à Accra : défilés, épreuves d'éloquence, prestations artistiques, puis couronnement de la Miss et de ses deux dauphines. La date exacte sera communiquée par le comité.",
      link: { href: "/evenement", label: "Voir l'événement" },
    },
  },
  {
    keywords: ["quand", "date", "calendrier", "annonce", "preselection", "etapes"],
    answer: {
      text: "Calendrier officiel : annonce des candidatures le 10 décembre 2026, présélection le 9 janvier 2027 au GNAT HALL. La finale se tiendra à une date communiquée par le comité.",
      link: { href: "/evenement", label: "Voir le calendrier" },
    },
  },
  {
    keywords: ["lieu", "ou se passe", "gnat", "accra", "salle", "endroit"],
    answer: {
      text: "Le concours se déroule au GNAT HALL, à Accra (Ghana). La présélection du 9 janvier 2027 et la soirée de gala y ont lieu.",
      link: { href: "/evenement", label: "En savoir plus" },
    },
  },
  {
    keywords: ["prix", "dotation", "gagner", "gain", "recompense", "montant"],
    answer: {
      text: "La dotation officielle : 500 $ pour Miss Guinée-Ghana, 300 $ pour la première dauphine et 200 $ pour la deuxième dauphine.",
      link: { href: "/evenement", label: "Voir les prix" },
    },
  },
  {
    keywords: ["vote", "voter", "soutenir", "soutien", "suffrage", "electeur"],
    answer: {
      text: "Le like du public est gratuit : cliquez sur « Liker » la candidate de votre choix, sans inscription. Un like par personne et par candidate. Des votes supplémentaires peuvent être achetés par Orange Money, MTN MoMo ou carte bancaire : envoyez le montant exact du pack, puis saisissez l'identifiant de transaction. Un identifiant ne peut servir qu'une seule fois et le montant reçu est contrôlé avant crédit.",
      link: { href: "/candidates", label: "Liker une candidate" },
    },
  },
  {
    keywords: ["candidat", "candidate", "candidature", "inscription", "inscrire", "participer", "postuler", "dossier"],
    answer: {
      text: "Pour candidater, remplissez le formulaire d'inscription (parcours, photos, présentation). Le comité examine chaque dossier : seules les candidatures retenues sont publiées. Vous pouvez modifier vos informations à tout moment ; les photos se verrouillent après validation.",
      link: { href: "/inscription", label: "Déposer ma candidature" },
    },
  },
  {
    keywords: ["condition", "eligib", "age", "reglement", "regle", "obligation"],
    answer: {
      text: "Le concours s'adresse aux jeunes étudiantes guinéennes vivant au Ghana, majeures (18 ans et plus). Le règlement complet précise les pièces à fournir et les engagements des candidates.",
      link: { href: "/reglement", label: "Lire le règlement" },
    },
  },
  {
    keywords: ["jury", "critere", "note", "notation", "bareme", "evaluation"],
    answer: {
      text: "Le jury indépendant note chaque candidate sur 5 critères pondérés : élégance et prestance (×3), éloquence et culture (×2), talent artistique (×2), engagement et leadership (×2), aisance sur scène (×1). Les notes restent confidentielles.",
    },
  },
  {
    keywords: ["classement", "resultat", "tete", "score", "rang"],
    answer: {
      text: "Le classement du public affiche les candidates par nombre de likes, votes payants inclus. Il est distinct des notes du jury, qui restent privées.",
      link: { href: "/classement", label: "Voir le classement" },
    },
  },
  {
    keywords: ["partenaire", "sponsor", "parrain", "mecene"],
    answer: {
      text: "Vous pouvez associer votre marque au concours via les formules de partenariat (à partir de 350 $). Le comité AEGG vous répond rapidement pour construire une offre adaptée.",
      link: { href: "/partenaires", label: "Devenir partenaire" },
    },
  },
  {
    keywords: ["contact", "whatsapp", "telephone", "numero", "email", "mail", "joindre", "ecrire"],
    answer: {
      text: "Le comité AEGG est joignable sur WhatsApp au +224 627 08 81 68 ou par e-mail à aegg2024@gmail.com. Vous pouvez aussi utiliser le bouton WhatsApp en bas de page.",
    },
  },
  {
    keywords: ["organis", "aegg", "association", "qui organise"],
    answer: {
      text: "Le concours est organisé par l'Association des Étudiants Guinéens au Ghana (AEGG), à Accra, au service de la communauté estudiantine guinéenne.",
      link: { href: "/evenement", label: "Découvrir l'organisation" },
    },
  },
  {
    keywords: ["photo", "image", "portrait"],
    answer: {
      text: "Lors de l'inscription, ajoutez des photos récentes : elles sont compressées automatiquement. Elles restent privées jusqu'à la validation du comité, puis sont publiées avec votre profil. Après validation, les photos ne sont plus modifiables, mais le reste du dossier reste modifiable.",
    },
  },
  {
    keywords: ["bonjour", "salut", "bonsoir", "hello", "coucou"],
    answer: {
      text: "Bonjour ! Je suis l'assistante du concours Miss Guinée-Ghana. Posez-moi une question sur les dates, le vote, la candidature ou la dotation.",
    },
  },
  {
    keywords: ["merci", "super", "parfait", "genial"],
    answer: {
      text: "Avec plaisir. Bonne découverte du concours !",
    },
  },
];

const fallback: Reply = {
  text: "Je n'ai pas la réponse exacte à cette question. Le comité AEGG peut vous répondre sur WhatsApp au +224 627 08 81 68 ou par e-mail à aegg2024@gmail.com.",
  link: { href: "/reglement", label: "Consulter le règlement" },
};

const suggestions = [
  "Quand a lieu le concours ?",
  "Comment voter ?",
  "Comment candidater ?",
  "Quels sont les prix ?",
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, " ");
}

function findAnswer(question: string): Reply {
  const text = normalize(question);
  let best: { score: number; answer: Reply } | null = null;

  for (const rule of rules) {
    let score = 0;
    for (const keyword of rule.keywords) {
      if (text.includes(normalize(keyword))) score += keyword.length;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { score, answer: rule.answer };
    }
  }

  return best?.answer ?? fallback;
}

const greeting: Message = {
  role: "bot",
  text: "Bonjour, je suis l'assistante du concours Miss Guinée-Ghana 2026. Je peux vous renseigner sur les dates, le lieu, la dotation, le vote ou la candidature.",
};

export function SiteAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, typing, open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || typing) return;

    setMessages((current) => [...current, { role: "user", text: trimmed }]);
    setInput("");
    setTyping(true);

    timerRef.current = setTimeout(() => {
      const answer = findAnswer(trimmed);
      setMessages((current) => [...current, { role: "bot", ...answer }]);
      setTyping(false);
    }, 550);
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Assistante du concours"
          className="fixed inset-x-4 bottom-24 z-50 flex max-h-[70vh] flex-col overflow-hidden border border-gold/25 bg-[#0d0905]/90 shadow-soft backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:w-[23rem]"
        >
          <div className="flex items-center gap-3 border-b border-sand bg-black/20 px-4 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/40 text-gold">
              <CrownIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-base leading-tight">Assistante du concours</p>
              <p className="text-[0.62rem] uppercase tracking-[0.16em] text-ink-muted">
                Réponse immédiate
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer l'assistante"
              className="grid h-8 w-8 place-items-center text-ink-muted transition hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "ml-8 border border-gold/25 bg-gold/15 px-3 py-2 text-ink"
                    : "mr-6 border border-white/10 bg-white/5 px-3 py-2 text-ink-soft"
                }
              >
                <p className="leading-relaxed">{message.text}</p>
                {message.link && (
                  <Link
                    href={message.link.href}
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.1em] text-gold hover:text-gold-light"
                  >
                    {message.link.label} →
                  </Link>
                )}
              </div>
            ))}
            {typing && (
              <p className="mr-6 inline-block border border-white/10 bg-white/5 px-3 py-2 text-ink-muted">
                Écrit…
              </p>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-2 border-t border-sand px-4 py-3">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => ask(suggestion)}
                  className="rounded-full border border-gold/30 px-3 py-1 text-[0.68rem] text-ink-soft transition hover:border-gold hover:text-ink"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2 border-t border-sand bg-black/20 px-3 py-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Posez votre question…"
              aria-label="Votre question"
              className="w-full border border-sand bg-[#0b0805] px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Envoyer"
              disabled={!input.trim() || typing}
              className="grid h-9 w-9 shrink-0 place-items-center bg-gold text-[#140f08] transition hover:bg-gold-light disabled:opacity-50"
            >
              <SendIcon className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contacter le comité sur WhatsApp"
          title="WhatsApp — +224 627 08 81 68"
          className="grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full bg-[#25d366] text-[#062b12] shadow-[0_10px_30px_-10px_rgba(37,211,102,0.7)] transition hover:brightness-110"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={open ? "Fermer l'assistante" : "Ouvrir l'assistante"}
          className="relative grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full border border-gold/50 bg-gradient-to-br from-[#e0c172] via-gold to-[#a98532] text-[#140f08] shadow-[0_10px_30px_-10px_rgba(201,162,75,0.8)] transition hover:brightness-105"
        >
          {open ? <CloseIcon className="h-6 w-6" /> : <ChatIcon className="h-6 w-6" />}
        </button>
      </div>
    </>
  );
}
