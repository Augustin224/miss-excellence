import Link from "next/link";
import { getApprovedCandidates, getTotalVotes } from "@/lib/candidates";
import { getSettings } from "@/lib/settings";
import { getActiveCriteria } from "@/lib/criteria";
import { CandidateCard } from "@/components/candidate-card";
import { EditionGallery } from "@/components/edition-gallery";
import { ArrowRightIcon, HeartIcon } from "@/components/icons";

const steps = [
  {
    number: "01",
    title: "Candidature",
    text: "Créez votre dossier en quelques minutes : parcours, photos et présentation personnelle.",
  },
  {
    number: "02",
    title: "Présélection",
    text: "Le comité examine chaque dossier. Seules les candidatures retenues sont publiées.",
  },
  {
    number: "03",
    title: "Vote du public",
    text: "Chaque visiteur soutient sa favorite, une fois par e-mail et par période de 12 heures.",
  },
  {
    number: "04",
    title: "Évaluation du jury",
    text: "Un jury indépendant note les candidates selon des critères pondérés, dans un espace privé.",
  },
];

export default async function HomePage() {
  const [settings, candidates, criteria, totalVotes] = await Promise.all([
    getSettings(),
    getApprovedCandidates(),
    getActiveCriteria(),
    getTotalVotes(),
  ]);

  const preview = candidates.slice(0, 3);
  const criteriaCount = criteria.length || 4;

  return (
    <>
      {/* Héros */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-rise">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow">{settings.contestEdition}</span>
              <span
                className={`badge ${
                  settings.votingOpen
                    ? "border border-success/25 bg-success/10 text-success"
                    : "border border-ink/10 bg-cream/70 text-ink-muted"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    settings.votingOpen ? "bg-success" : "bg-ink-muted"
                  }`}
                />
                {settings.votingOpen ? "Votes ouverts" : "Votes bientôt ouverts"}
              </span>
            </div>

            <h1 className="mt-7 text-[clamp(2.6rem,5.6vw,4.4rem)] leading-[1.06] tracking-[-0.02em]">
              La jeunesse guinéenne
              <br />
              <em className="italic text-bordeaux">sur la scène d&apos;Accra.</em>
            </h1>

            <p className="mt-7 max-w-xl text-[1.02rem] leading-relaxed text-ink-soft">
              Concours culturel et artistique de l&apos;Association des Étudiants Guinéens au Ghana,
              {` ${settings.contestName} `}
              célèbre la beauté, l&apos;intelligence et le talent des jeunes étudiantes guinéennes
              du Ghana. Découvrez les candidates retenues, soutenez votre favorite et suivez une
              évaluation exigeante, menée par un jury indépendant.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/inscription" className="btn btn-primary">
                Déposer ma candidature
              </Link>
              <Link href="/candidates" className="btn btn-outline">
                Découvrir les candidates
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-sand pt-7 sm:mt-12 sm:gap-6 sm:pt-8">
              <div>
                <dt className="whitespace-nowrap text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-ink-muted sm:text-[0.65rem] sm:tracking-[0.18em]">
                  Candidates
                </dt>
                <dd className="mt-1 font-serif text-3xl">{candidates.length}</dd>
              </div>
              <div>
                <dt className="whitespace-nowrap text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-ink-muted sm:text-[0.65rem] sm:tracking-[0.18em]">
                  Votes exprimés
                </dt>
                <dd className="mt-1 font-serif text-3xl">{totalVotes}</dd>
              </div>
              <div>
                <dt className="whitespace-nowrap text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-ink-muted sm:text-[0.65rem] sm:tracking-[0.18em]">
                  Critères jury
                </dt>
                <dd className="mt-1 font-serif text-3xl">{criteriaCount}</dd>
              </div>
            </dl>
          </div>

          <div className="animate-rise">
            <div className="border border-sand border-t-2 border-t-gold bg-cream/70 backdrop-blur-md">
              <div className="border-b border-sand px-7 py-5">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-gold">
                  Fiche officielle
                </p>
                <p className="mt-2 font-serif text-2xl leading-tight">
                  {settings.contestEdition} · GNAT HALL
                </p>
                <p className="mt-1 text-xs text-ink-muted">Accra, Ghana</p>
              </div>
              <dl className="divide-y divide-sand text-sm">
                <div className="flex flex-col gap-1 px-7 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Annonce des candidatures
                  </dt>
                  <dd className="font-serif text-lg">10 décembre 2026</dd>
                </div>
                <div className="flex flex-col gap-1 px-7 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Présélection
                  </dt>
                  <dd className="font-serif text-lg">9 janvier 2027</dd>
                </div>
                <div className="flex flex-col gap-1 px-7 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Finale
                  </dt>
                  <dd className="text-ink-soft">Date communiquée par le comité</dd>
                </div>
                <div className="flex flex-col gap-1 px-7 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Dotation
                  </dt>
                  <dd className="font-serif text-lg">500 $ · 300 $ · 200 $</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Parcours */}
      <section id="concours" className="border-y border-sand bg-cream/60">
        <div className="container-page py-20">
          <div data-reveal className="max-w-2xl">
            <p className="eyebrow">Le concours</p>
            <h2 className="mt-3 section-title">Un parcours en quatre temps</h2>
            <p className="mt-4 text-ink-soft">
              De la candidature à la consécration, chaque étape est encadrée par le comité
              d&apos;organisation.
            </p>
          </div>

          <ol className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li
                key={step.number}
                data-reveal
                className={`border-t border-ink/15 pt-5 ${index > 0 ? `d${index}` : ""}`}
              >
                <span className="font-serif text-2xl italic text-gold">{step.number}</span>
                <h3 className="mt-3 text-xl">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* La soirée */}
      <section className="container-page py-20">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div data-reveal>
            <p className="eyebrow">La soirée</p>
            <h2 className="mt-3 section-title">Une consécration à Accra</h2>
            <p className="mt-4 max-w-xl text-ink-soft">
              La finale se joue lors d&apos;une soirée de gala au GNAT HALL d&apos;Accra :
              défilés, épreuves d&apos;éloquence et prestations artistiques, dans une ambiance
              professionnelle et festive. La Miss et ses deux dauphines y sont couronnées.
            </p>
            <dl className="mt-8 space-y-4 text-sm">
              <div className="flex gap-4">
                <dt className="w-28 shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  Lieu
                </dt>
                <dd className="text-ink-soft">GNAT HALL — Accra, Ghana</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-28 shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  Édition
                </dt>
                <dd className="text-ink-soft">{settings.contestEdition}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-28 shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  Organisation
                </dt>
                <dd className="text-ink-soft">Association des Étudiants Guinéens au Ghana</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/evenement" className="btn btn-outline btn-sm">
                Le programme de la soirée
              </Link>
              <Link href="/partenaires" className="btn btn-outline btn-sm">
                Devenir partenaire
              </Link>
            </div>
          </div>

          <div
            data-reveal
            className="d1 border-t border-ink/15 pt-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
          >
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold">
              Dotation
            </p>
            <ul className="mt-5 divide-y divide-sand">
              <li className="flex items-baseline justify-between gap-4 py-4">
                <span className="font-serif text-xl">Miss Guinée-Ghana</span>
                <span className="font-serif text-2xl text-bordeaux">500 $</span>
              </li>
              <li className="flex items-baseline justify-between gap-4 py-4">
                <span className="font-serif text-xl">Première dauphine</span>
                <span className="font-serif text-2xl text-bordeaux">300 $</span>
              </li>
              <li className="flex items-baseline justify-between gap-4 py-4">
                <span className="font-serif text-xl">Deuxième dauphine</span>
                <span className="font-serif text-2xl text-bordeaux">200 $</span>
              </li>
            </ul>
            <p className="mt-5 text-xs text-ink-muted">
              Dotation de référence du dossier officiel, complétée par les tenues, la mise en beauté
              et la prise en charge des candidates.
            </p>
          </div>
        </div>
      </section>

      {/* L'édition en images */}
      <section className="container-page border-t border-sand pb-20 pt-12">
        <div
          data-reveal
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">Notre vision</p>
            <h2 className="mt-3 section-title">L&apos;édition 2025 en images</h2>
            <p className="mt-4 text-ink-soft">
              Une consécration, des lauréates récompensées et une communauté réunie : ces images
              racontent ce que le concours veut offrir à la jeunesse guinéenne du Ghana.
            </p>
          </div>
          <Link
            href="/evenement"
            className="inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-light"
          >
            Découvrir notre vision
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        <EditionGallery />
      </section>

      {/* Candidates */}
      <section className="container-page py-20">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow">La sélection</p>
            <h2 className="mt-3 section-title">Les candidates</h2>
          </div>
          {candidates.length > 0 && (
            <Link
              href="/candidates"
              className="inline-flex items-center gap-2 text-sm font-medium text-bordeaux hover:text-bordeaux-deep"
            >
              Voir toutes les candidates
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          )}
        </div>

        {preview.length > 0 ? (
          <div
            data-reveal
            className={`mt-8 grid gap-3 sm:mt-10 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 ${
              preview.length > 1 ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            {preview.map((candidate) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                showVotes={settings.showVoteCounts}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-6 border border-sand bg-cream/60 p-8 md:grid-cols-[1.2fr_0.8fr] md:items-center">
            <div>
              <p className="font-serif text-3xl">La sélection est en cours</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
                Les dossiers reçus sont examinés par le comité. Les profils retenus seront publiés
                ici dès validation, prêts à recevoir les votes du public.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              {settings.inscriptionsOpen ? (
                <Link href="/inscription" className="btn btn-primary">
                  Candidater maintenant
                </Link>
              ) : (
                <span className="badge border border-ink/10 bg-cream text-ink-muted">
                  Inscriptions closes
                </span>
              )}
              <span className="text-xs text-ink-muted">Validation humaine, sans publication automatique.</span>
            </div>
          </div>
        )}
      </section>

      {/* Jury */}
      <section className="border-y border-sand bg-cream/60">
        <div className="container-page grid gap-12 py-20 lg:grid-cols-2 lg:items-center">
          <div data-reveal>
            <p className="eyebrow">Le jury</p>
            <h2 className="mt-3 section-title">Une évaluation transparente et exigeante</h2>
            <p className="mt-5 text-ink-soft">
              Chaque membre du jury dispose d&apos;un accès personnel et note les candidates sur des
              critères définis par l&apos;organisation. Les notes sont pondérées pour refléter
              l&apos;importance de chaque dimension.
            </p>
            <p className="mt-4 text-ink-soft">
              Le vote du public et les notes du jury sont suivis séparément : la transparence pour
              le public, la confidentialité pour les délibérations.
            </p>
            <div className="mt-7 flex flex-wrap gap-6 text-sm">
              <span className="inline-flex items-center gap-2 text-ink-soft">
                <HeartIcon className="h-4 w-4 text-bordeaux" />
                1 vote gratuit / 12 h / e-mail
              </span>
              <span className="inline-flex items-center gap-2 text-ink-soft">
                <span className="text-gold">—</span>
                Notes sur 10
              </span>
              <span className="inline-flex items-center gap-2 text-ink-soft">
                <span className="text-gold">—</span>
                Critères pondérés
              </span>
            </div>
          </div>

          <div data-reveal className="d1 border border-sand bg-cream/70 p-7 backdrop-blur-md">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold">
              Barème indicatif
            </p>
            <ul className="mt-5 divide-y divide-sand">
              {(criteria.length > 0
                ? criteria
                : [
                    { id: "1", label: "Élégance & prestance", description: "Port, attitude et présence", weight: 3 },
                    { id: "2", label: "Éloquence & culture", description: "Expression et culture générale", weight: 2 },
                    { id: "3", label: "Talent artistique", description: "Prestation et créativité", weight: 2 },
                    { id: "4", label: "Engagement & leadership", description: "Projet et personnalité", weight: 2 },
                    { id: "5", label: "Aisance sur scène", description: "Défilé et maîtrise de soi", weight: 1 },
                  ]
              ).map((criterion) => (
                <li key={criterion.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="font-medium">{criterion.label}</p>
                    <p className="text-sm text-ink-muted">{criterion.description}</p>
                  </div>
                  <span className="badge border border-gold/30 bg-gold/10 text-gold">
                    ×{criterion.weight}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-ink-muted">
              Le barème définitif est arrêté par le comité avant l&apos;ouverture des votes.
            </p>
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="container-page py-20">
        <div
          data-reveal
          className="relative border border-bordeaux-deep bg-gold px-8 py-14 text-center text-[#0a0806] md:px-16"
        >
          <div
            className="pointer-events-none absolute inset-3 border border-black/15"
            aria-hidden="true"
          />
          <div className="relative">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-[#0a0806]/70">
              {settings.contestEdition}
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl font-serif text-4xl leading-tight md:text-5xl">
              Le public a son mot à dire.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#0a0806]/75">
              Découvrez les profils retenus, soutenez votre favorite et suivez le classement tout au
              long du concours.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/candidates" className="btn border border-[#0a0806] bg-[#0a0806] text-gold hover:bg-[#17120a]">
                Voir les candidates
              </Link>
              <Link
                href="/classement"
                className="btn border border-[#0a0806]/30 bg-transparent text-[#0a0806] hover:bg-black/5"
              >
                Consulter le classement
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
