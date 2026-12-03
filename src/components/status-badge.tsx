import type { CandidateStatus } from "@/lib/types";

const styles: Record<CandidateStatus, { label: string; className: string }> = {
  draft: {
    label: "Brouillon",
    className: "bg-ink/5 text-ink-soft border border-ink/10",
  },
  submitted: {
    label: "En cours d'examen",
    className: "bg-warning/10 text-warning border border-warning/20",
  },
  approved: {
    label: "Publiée",
    className: "bg-success/10 text-success border border-success/20",
  },
  rejected: {
    label: "Non retenue",
    className: "bg-danger/10 text-danger border border-danger/20",
  },
};

export function StatusBadge({ status }: { status: CandidateStatus }) {
  const config = styles[status] ?? styles.submitted;
  return <span className={`badge ${config.className}`}>{config.label}</span>;
}
