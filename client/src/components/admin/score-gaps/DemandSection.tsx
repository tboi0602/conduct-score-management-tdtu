import type { ReactNode } from "react";

export function DemandSection({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#dce4ef] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-[#102a50]">{title}</h2>
          {hint ? <p className="text-xs text-[#66758a]">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
