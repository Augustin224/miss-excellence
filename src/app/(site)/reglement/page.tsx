import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Règlement du concours" };

export default async function ReglementPage() {
  const settings = await getSettings();

  return (
    <div className="container-page max-w-3xl py-14 lg:py-20">
      <header data-reveal>
        <p className="eyebrow">Informations officielles</p>
        <h1 className="mt-3 section-title">Règlement du concours</h1>
        <p className="mt-4 text-ink-soft">
          {settings.contestName} — {settings.contestEdition}. Organisé par l&apos;Association des
          Étudiants Guinéens au Ghana (AEGG), ce règlement encadre les candidatures, le vote du
          public et l&apos;évaluation du jury.
        </p>
      </header>

      <div className="mt-12 space-y-10 text-[0.95rem] leading-relaxed text-ink-soft">
        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">1. Conditions de candidature</h2>
          <p className="mt-3">
            La candidature est ouverte aux personnes majeures. Le dossier comprend les informations
            personnelles demandées, une présentation et des photos. Les informations sensibles
            (téléphone, date de naissance, adresse) ne sont accessibles qu&apos;au comité
            d&apos;organisation.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">2. Présélection et publication</h2>
          <p className="mt-3">
            Aucune candidature n&apos;est publiée automatiquement. Chaque dossier est examiné par le
            comité. Seules les candidatures retenues apparaissent sur le site et sont soumises au
            vote du public. Une candidature non retenue peut être motivée et renvoyée après
            correction.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">3. Like et vote du public</h2>
          <p className="mt-3">
            Chaque visiteur peut liker une candidate d&apos;un simple clic, sans création de compte.
            Un même navigateur ne peut liker qu&apos;une fois chaque candidate. Le nombre de likes
            est public et entre dans le classement du public. L&apos;organisation peut suspendre ou
            clôturer les likes à tout moment.
          </p>
          <p className="mt-3">
            Des votes supplémentaires peuvent être achetés par mobile money (Orange Money Guinée,
            MTN MoMo Ghana) ou par carte bancaire internationale (Visa, Mastercard). Le votant paie
            le montant exact du pack choisi, puis renseigne l&apos;identifiant de transaction : le
            comité vérifie le montant réellement reçu et crédite les votes sous 24 heures. Le
            nombre de votes est déterminé par le montant reçu : 5 000 GNF = 1 vote, 20 000 GNF = 5
            votes, 35 000 GNF = 10 votes. Un identifiant de transaction ne peut être utilisé
            qu&apos;une seule fois. Si le montant ne correspond à aucun pack, la commande n&apos;est
            pas créditée. Pour les cartes, un
            lien de paiement sécurisé est transmis par WhatsApp depuis n&apos;importe quel pays. Les
            votes achetés s&apos;ajoutent aux likes et ne sont pas soumis à la limite d&apos;un like
            par navigateur. Les achats sont définitifs et non remboursables, sauf défaillance
            technique de notre part.
          </p>
          <p className="mt-3">
            Toute tentative de fraude (automatisation, likes en série, manipulation) peut entraîner
            l&apos;annulation des likes concernés.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">4. Évaluation du jury</h2>
          <p className="mt-3">
            Les membres du jury disposent d&apos;un accès personnel et confidentiel. Ils notent les
            candidates sur des critères pondérés arrêtés par l&apos;organisation : élégance et
            prestance, éloquence et culture, talent artistique, engagement et leadership, aisance sur
            scène. Les notes du jury ne sont pas publiques.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">5. Classement et dotation</h2>
          <p className="mt-3">
            À l&apos;issue de la soirée de gala, la Miss et ses deux dauphines sont désignées à partir
            du vote du public et des notes du jury. La dotation de référence est de 500 dollars
            pour la Miss, 300 dollars pour la première dauphine et 200 dollars pour la deuxième
            dauphine. L&apos;organisation prend également en charge les tenues de cérémonie, la mise
            en beauté et le transport des candidates lors de l&apos;événement.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">6. Données personnelles et images</h2>
          <p className="mt-3">
            Les données collectées servent uniquement à la gestion du concours. Les photos des
            candidates ne sont visibles publiquement qu&apos;après validation du dossier. Toute
            candidate peut demander la correction ou la suppression de ses données en contactant le
            comité d&apos;organisation.
          </p>
        </section>

        <section data-reveal>
          <h2 className="font-serif text-2xl text-ink">7. Organisation</h2>
          <p className="mt-3">
            Le concours est organisé par l&apos;Association des Étudiants Guinéens au Ghana (AEGG),
            organisation apolitique qui promeut l&apos;intégration, la culture guinéenne et
            l&apos;excellence académique depuis seize ans. Le comité d&apos;organisation, présidé par
            Monsieur Sékou GASSAMA, arrête le calendrier, valide les dossiers et supervise le vote
            comme les délibérations.
          </p>
          <p className="mt-3">
            Siège : Alajo, Kotei Robertson St — Accra, Ghana.
            <br />
            <a className="underline decoration-gold/50 underline-offset-4" href="mailto:aegg2024@gmail.com">
              aegg2024@gmail.com
            </a>
            {" · "}
            <a className="underline decoration-gold/50 underline-offset-4" href="tel:+2330531691086">
              +233 053 16 91 086
            </a>
          </p>
        </section>

        <section data-reveal className="border border-sand bg-cream p-6">
          <h2 className="font-serif text-2xl text-ink">Une question ?</h2>
          <p className="mt-3">
            Le comité d&apos;organisation reste à votre disposition pour toute précision sur le
            déroulement du concours.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/inscription" className="btn btn-primary btn-sm">
              Déposer ma candidature
            </Link>
            <Link href="/candidates" className="btn btn-outline btn-sm">
              Voir les candidates
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
