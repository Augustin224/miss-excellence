import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { CrownIcon, MapPinIcon } from "@/components/icons";
import { EditionGallery } from "@/components/edition-gallery";

export const metadata: Metadata = { title: "L'événement" };

const objectives = [
  {
    title: "Célébrer la jeune fille guinéenne",
    text: "Mettre en lumière la beauté, le talent et l'intelligence des étudiantes guinéennes vivant au Ghana.",
  },
  {
    title: "Promouvoir la culture guinéenne",
    text: "Faire rayonner l'image et la culture de la Guinée auprès de la communauté francophone et africaine.",
  },
  {
    title: "Renforcer les liens",
    text: "Créer des ponts diplomatiques, culturels et fraternels entre les communautés étudiantes.",
  },
  {
    title: "Ouvrir une scène",
    text: "Offrir une plateforme d'expression et de leadership aux jeunes filles guinéennes.",
  },
];

const prizes = [
  { title: "Miss Guinée-Ghana", amount: "500 $" },
  { title: "Première dauphine", amount: "300 $" },
  { title: "Deuxième dauphine", amount: "200 $" },
];

export default async function EvenementPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-14 lg:py-20">
      <header className="max-w-3xl" data-reveal>
        <p className="eyebrow">L&apos;événement</p>
        <h1 className="mt-3 section-title">Une soirée de gala à Accra</h1>
        <p className="mt-4 text-ink-soft">
          {settings.contestName} est le grand rendez-vous culturel et artistique de
          l&apos;Association des Étudiants Guinéens au Ghana. Une soirée professionnelle et festive,
          rythmée par des prestations artistiques, culturelles et musicales, au terme de laquelle la
          Miss et ses deux dauphines sont couronnées.
        </p>
      </header>

      <div className="mt-10 grid gap-4 sm:grid-cols-3" data-reveal>
        <div className="card flex flex-col gap-3 p-6">
          <MapPinIcon className="h-5 w-5 text-gold" />
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Lieu
          </p>
          <p className="font-serif text-xl leading-snug">
            GNAT HALL
            <span className="block text-sm font-sans text-ink-soft">Accra — Ghana</span>
          </p>
        </div>
        <div className="card flex flex-col gap-3 p-6">
          <CrownIcon className="h-5 w-5 text-gold" />
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Édition
          </p>
          <p className="font-serif text-xl leading-snug">{settings.contestEdition}</p>
          <p className="text-sm text-ink-soft">Présélection le 9 janvier 2027.</p>
        </div>
        <div className="card flex flex-col gap-3 p-6">
          <span className="h-4 w-4 border border-gold" aria-hidden="true" />
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Format
          </p>
          <p className="font-serif text-xl leading-snug">Soirée de gala</p>
          <p className="text-sm text-ink-soft">
            Défilés, épreuves d&apos;éloquence, prestations et remise des prix.
          </p>
        </div>
      </div>


      <section className="mt-16">
        <div className="max-w-2xl" data-reveal>
          <p className="eyebrow">Calendrier</p>
          <h2 className="mt-3 section-title">Les étapes officielles</h2>
          <p className="mt-4 text-ink-soft">
            Présélection et finale sont annoncées par le comité d&apos;organisation. Les dates
            ci-dessous sont celles communiquées aux candidates.
          </p>
        </div>
        <ol className="mt-8 divide-y divide-sand border-y border-sand">
          <li className="grid gap-2 py-6 sm:grid-cols-[11rem_1fr] sm:gap-8" data-reveal>
            <span className="font-serif text-xl text-gold">10 décembre 2026</span>
            <div>
              <p className="font-medium">Annonce des candidatures</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Le comité publie la liste des candidates retenues et ouvre la période de
                préparation.
              </p>
            </div>
          </li>
          <li className="grid gap-2 py-6 sm:grid-cols-[11rem_1fr] sm:gap-8" data-reveal>
            <span className="font-serif text-xl text-gold">9 janvier 2027</span>
            <div>
              <p className="font-medium">Présélection</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Épreuves de sélection devant le comité au GNAT HALL, à Accra.
              </p>
            </div>
          </li>
          <li className="grid gap-2 py-6 sm:grid-cols-[11rem_1fr] sm:gap-8" data-reveal>
            <span className="font-serif text-xl text-gold">Date du comité</span>
            <div>
              <p className="font-medium">Finale — soirée de gala</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Défilés, éloquence et prestations artistiques, puis couronnement de la Miss et de
                ses deux dauphines.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="mt-16">
        <div className="max-w-2xl" data-reveal>
          <p className="eyebrow">Les objectifs</p>
          <h2 className="mt-3 section-title">Pourquoi ce concours existe</h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {objectives.map((objective, index) => (
            <div
              key={objective.title}
              data-reveal
              className={`border border-sand bg-cream p-6 ${index % 2 === 1 ? "d1" : ""}`}
            >
              <h3 className="font-serif text-xl">{objective.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{objective.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="max-w-2xl" data-reveal>
          <p className="eyebrow">Notre vision</p>
          <h2 className="mt-3 section-title">Une scène, une communauté, une fierté</h2>
          <p className="mt-4 text-ink-soft">
            Le concours ne s&apos;arrête pas à une soirée : il révèle des étudiantes guinéennes du
            Ghana, crée des liens durables entre les deux pays et donne à la jeunesse une scène où
            exprimer son talent, sa culture et son ambition. L&apos;édition 2025 en est la preuve —
            une salle comble, des finalistes préparées et des lauréates récompensées pour leur
            parcours.
          </p>
        </div>
        <EditionGallery />
      </section>

      <section className="mt-16">
        <div className="max-w-2xl" data-reveal>
          <p className="eyebrow">La dotation</p>
          <h2 className="mt-3 section-title">Les prix de la soirée</h2>
          <p className="mt-4 text-ink-soft">
            La dotation récompense l&apos;excellence globale, à parts égales entre le vote du public
            et l&apos;évaluation du jury.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {prizes.map((prize, index) => (
            <div
              key={prize.title}
              data-reveal
              className={`border p-6 ${index === 1 ? "d1" : index === 2 ? "d2" : ""} ${
                index === 0
                  ? "border-gold/40 bg-gold/10"
                  : "border-sand bg-cream"
              }`}
            >
              <p className="font-serif text-4xl text-bordeaux">{prize.amount}</p>
              <p className="mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                {prize.title}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 border border-sand bg-cream/60 p-8 md:p-10" data-reveal>
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow">L&apos;organisation</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight">
              L&apos;Association des Étudiants Guinéens au Ghana
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">
              Organisation dynamique et apolitique, l&apos;AEGG œuvre depuis seize ans pour
              l&apos;intégration et l&apos;épanouissement de la communauté estudiantine guinéenne à
              travers des projets éducatifs, culturels et sociaux. Le concours
              {` ${settings.contestName} `}
              en est l&apos;un des rendez-vous phares.
            </p>
            <p className="mt-4 text-sm text-ink-soft">
              Alajo, Kotei Robertson St — Accra, Ghana
              <br />
              <a className="underline decoration-gold/50 underline-offset-4" href="mailto:aegg2024@gmail.com">
                aegg2024@gmail.com
              </a>
              {" · "}
              <a className="underline decoration-gold/50 underline-offset-4" href="tel:+2330531691086">
                +233 053 16 91 086
              </a>
              {" · "}
              <a
                className="underline decoration-gold/50 underline-offset-4"
                href="https://wa.me/224627088168"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp +224 627 08 81 68
              </a>
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/partenaires" className="btn btn-primary">
              Devenir partenaire
            </Link>
            <Link href="/candidates" className="btn btn-outline">
              Découvrir les candidates
            </Link>
            <Link href="/inscription" className="btn btn-outline">
              Déposer ma candidature
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
