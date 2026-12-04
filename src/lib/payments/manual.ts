export const MANUAL_OPERATORS = ["orange-money-gn", "mtn-momo-gh", "card-international"] as const;

export type ManualOperator = (typeof MANUAL_OPERATORS)[number];

export const manualPayment = {
  recipient: "AEGG – Miss Guinée-Ghana",
  whatsapp: "https://wa.me/224627088168",
  whatsappLabel: "+224 627 08 81 68",
  channels: {
    "orange-money-gn": {
      label: "Orange Money Guinée",
      number: "+224 627 08 81 68",
      currency: "GNF",
      note: "Envoyez le montant exact en francs guinéens.",
    },
    "mtn-momo-gh": {
      label: "MTN MoMo Ghana",
      number: "+233 53 16 91 086",
      currency: "GHS",
      note: "Envoyez l'équivalent en cedis ; le comité confirme le taux par WhatsApp avant l'envoi.",
    },
    "card-international": {
      label: "Carte bancaire (international)",
      number: "",
      currency: "GNF",
      note: "Demandez le lien de paiement sécurisé sur WhatsApp, réglez par Visa ou Mastercard depuis n'importe quel pays, puis revenez avec l'identifiant de transaction.",
    },
  },
} as const;

export function manualChannel(operator: ManualOperator) {
  return manualPayment.channels[operator];
}

export function isManualOperator(value: string): value is ManualOperator {
  return (MANUAL_OPERATORS as readonly string[]).includes(value);
}
