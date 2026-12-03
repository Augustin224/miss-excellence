import Link from "next/link";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <span className="grid h-14 w-14 place-items-center border border-gold/40 font-serif text-2xl text-gold">
        M
      </span>
      <h3 className="mt-5 font-serif text-2xl">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn btn-primary mt-7">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
