import type { ReactNode } from "react";

export function DemandSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#dce4ef] bg-white">
      <h2 className="px-4 py-3 text-sm font-bold text-[#102a50]">{title}</h2>
      {children}
    </section>
  );
}
