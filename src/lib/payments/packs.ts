export interface VotePack {
  id: string;
  votes: number;
  amount: number;
  label: string;
  note: string;
  highlight?: boolean;
}

export const VOTE_CURRENCY = "GNF";

// Prix de référence en francs guinéens. Modifier ici, jamais côté client.
export const votePacks: VotePack[] = [
  { id: "pack-1", votes: 1, amount: 5000, label: "1 vote", note: "5 000 GNF / vote" },
  {
    id: "pack-5",
    votes: 5,
    amount: 20000,
    label: "5 votes",
    note: "4 000 GNF / vote",
    highlight: true,
  },
  { id: "pack-10", votes: 10, amount: 35000, label: "10 votes", note: "3 500 GNF / vote" },
];

export function getVotePack(id: string) {
  return votePacks.find((pack) => pack.id === id) ?? null;
}

export function formatGnf(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} GNF`;
}
