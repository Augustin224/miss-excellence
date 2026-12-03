import { env } from "@/lib/env";

export async function sendVoteCodeEmail(params: {
  to: string;
  code: string;
  candidateName: string;
  contestName: string;
}) {
  const subject = `Votre code de vote — ${params.contestName}`;
  const text = [
    "Bonjour,",
    "",
    `Voici votre code de confirmation pour voter pour ${params.candidateName} :`,
    "",
    `    ${params.code}`,
    "",
    "Ce code expire dans 10 minutes.",
    "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message.",
    "",
    params.contestName,
  ].join("\n");

  if (!env.resendKey) {
    console.info(`[vote] Code pour ${params.to} : ${params.code}`);
    return false;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.mailFrom,
      to: params.to,
      subject,
      text,
    }),
  });

  if (!response.ok) {
    throw new Error("L'envoi de l'e-mail a échoué.");
  }
  return true;
}
