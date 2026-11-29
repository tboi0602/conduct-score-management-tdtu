import type { ReactNode } from "react";

/** White card with a compact title row, used by every dashboard section. */
export function DashboardPanel({
  title,
  description,
  action,
  className = "",
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`flex min-w-0 flex-col rounded-2xl border border-[#dde6f0] bg-white p-5 shadow-[0_12px_32px_-28px_rgba(16,42,80,.45)] ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#102a50]">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-[#6b7f9c]">{description}</p> : null}
        </div>
        {action}
      </header>
      <div className="mt-4 min-w-0 flex-1">{children}</div>
    </article>
  );
}

export function DashboardEmpty({ message }: { message: string }) {
  return (
    <div className="grid h-full min-h-32 place-items-center rounded-xl border border-dashed border-[#d6e1ee] bg-[#f8fafd] px-4 text-center text-xs text-[#6b7f9c]">
      {message}
    </div>
  );
}
