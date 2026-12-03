import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Partenaires & sponsoring" };

const reasons = [
  {
    title: "Une audience engagée",
    text: "Une visibilité prestigieuse auprès d'un large public africain, étudiant et francophone.",
  },
  {
    title: "Une image valorisante",
    text: "Associez votre marque à un événement culturel, éducatif et porteur de sens.",
  },
  {
    title: "La jeunesse de la diaspora",
    text: "Encouragez la jeunesse guinéenne installée au Ghana et soutenez ses talents.",
  },
  {
    title: "Une présence médiatique",
    text: "TV, radios et réseaux sociaux relaient l'événement et ses partenaires.",
  },
];

const benefits = [
  "Logo sur les affiches, banderoles, flyers et réseaux sociaux.",
  "Stand publicitaire pendant la soirée.",
  "Mention officielle dans tous les communiqués de presse.",
  "Annonce et remerciement spécial le jour de l'événement.",
  "Remise d'un certificat d'honneur de sponsor officiel.",
];

const tiers = [
  {
    name: "Sponsor officiel",
    amount: "à partir de 1 000 $",
    detail: "Couverture de 50 % de la location de la salle.",
    featured: true,
  },
  {
    name: "Co-sponsor",
    amount: "à partir de 600 $",
    detail: "Participation à 35 % des prix et cadeaux de la Miss et de ses dauphines.",
    featured: false,
  },
  {
    name: "Partenaire",
    amount: "à partir de 350 $",
    detail: "Participation à 35 % de l'habillement et des tenues traditionnelles des candidates.",
    featured: false,
  },
];

export default async function PartenairesPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-14 lg:py-20">
      <header className="max-w-3xl" data-reveal>
        <p className="eyebrow">Partenaires</p>
        <h1 className="mt-3 section-title">Associez votre marque à une soirée de prestige</h1>
        <p className="mt-4 text-ink-soft">
          {settings.contestName} rassemble chaque année la communauté étudiante guinéenne du Ghana
          autour d&apos;un événement culturel et festif. Votre soutien contribue directement à la
          réussite de cette soirée et au rayonnement de la jeunesse guinéenne.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            className="btn btn-primary"
            href="mailto:aegg2024@gmail.com?subject=Partenariat%20Miss%20Guin%C3%A9e-Ghana"
          >
            Écrire au comité
          </a>
          <Link className="btn btn-outline" href="/evenement">
            Découvrir l&apos;événement
          </Link>
        </div>
      </header>

      <section className="mt-16">
        <div className="max-w-2xl" data-reveal>
          <p className="eyebrow">Pourquoi nous soutenir</p>
          <h2 className="mt-3 section-title">Un partenariat qui a du sens</h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {reasons.map((reason, index) => (
            <div
              key={reason.title}
              data-reveal
              className={`border border-sand bg-cream p-6 ${index % 2 === 1 ? "d1" : ""}`}
            >
              <h3 className="font-serif text-xl">{reason.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{reason.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
        <div data-reveal>
          <p className="eyebrow">Formules</p>
          <h2 className="mt-3 section-title">Les catégories de sponsoring</h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Chaque formule peut être adaptée en nature, en services ou en numéraire. Le comité vous
            accompagne pour définir la contrepartie la plus juste.
          </p>
        </div>
        <div className="space-y-4">
          {tiers.map((tier, index) => (
            <div
              key={tier.name}
              data-reveal
              className={`flex ${index === 1 ? "d1" : index === 2 ? "d2" : ""} flex flex-wrap items-center justify-between gap-4 border p-6 ${
                tier.featured ? "border-gold/40 bg-gold/10" : "border-sand bg-cream"
              }`}
            >
              <div>
                <h3 className="font-serif text-2xl">{tier.name}</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{tier.detail}</p>
              </div>
              <span className="badge whitespace-nowrap border border-bordeaux/20 bg-cream font-semibold text-bordeaux">
                {tier.amount}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 bg-night px-8 py-12 text-ink md:px-12" data-reveal>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-gold-light">
              Contreparties
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-tight">
              Ce que votre marque reçoit
            </h2>
            <ul className="mt-6 grid gap-3 text-sm text-white/75 sm:grid-cols-2">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex gap-3">
                  <span className="mt-[0.45rem] text-gold-light">—</span>
                  <span className="leading-relaxed">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-white/15 bg-cream/5 p-6">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-light">
              Contact sponsoring
            </p>
            <ul className="mt-4 space-y-2 text-sm text-white/75">
              <li>
                <a className="hover:text-white" href="mailto:aegg2024@gmail.com">
                  aegg2024@gmail.com
                </a>
              </li>
              <li>
                <a className="hover:text-white" href="tel:+2330531691086">
                  +233 053 16 91 086
                </a>
              </li>
              <li className="leading-relaxed">
                Alajo, Kotei Robertson St
                <br />
                Accra — Ghana
              </li>
              <li className="pt-2 text-white/55">Président : Sékou GASSAMA</li>
            </ul>
            <a
              className="btn btn-gold btn-sm mt-5 w-full"
              href="mailto:aegg2024@gmail.com?subject=Partenariat%20Miss%20Guin%C3%A9e-Ghana"
            >
              Nous contacter
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
