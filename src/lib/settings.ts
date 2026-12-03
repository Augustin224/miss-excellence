import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export interface Settings {
  votingOpen: boolean;
  paidVotingOpen: boolean;
  showVoteCounts: boolean;
  showPublicRanking: boolean;
  inscriptionsOpen: boolean;
  contestName: string;
  contestEdition: string;
}

export const defaultSettings: Settings = {
  votingOpen: false,
  paidVotingOpen: false,
  showVoteCounts: true,
  showPublicRanking: false,
  inscriptionsOpen: true,
  contestName: "Miss Guinée-Ghana",
  contestEdition: "Édition 2027",
};

export const getSettings = cache(async (): Promise<Settings> => {
  if (!isSupabaseConfigured) return defaultSettings;

  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("key, value");
  if (!data) return defaultSettings;

  const map = Object.fromEntries(data.map((row) => [row.key, row.value]));

  return {
    votingOpen: Boolean(map.voting_open ?? defaultSettings.votingOpen),
    paidVotingOpen: Boolean(map.paid_voting_open ?? defaultSettings.paidVotingOpen),
    showVoteCounts: Boolean(map.show_vote_counts ?? defaultSettings.showVoteCounts),
    showPublicRanking: Boolean(map.show_public_ranking ?? defaultSettings.showPublicRanking),
    inscriptionsOpen: Boolean(map.inscriptions_open ?? defaultSettings.inscriptionsOpen),
    contestName:
      typeof map.contest_name === "string" ? map.contest_name : defaultSettings.contestName,
    contestEdition:
      typeof map.contest_edition === "string"
        ? map.contest_edition
        : defaultSettings.contestEdition,
  };
});
