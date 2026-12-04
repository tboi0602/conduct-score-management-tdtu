import type { CriterionGap } from "@/types/score-gap";

export function CriterionProgress({ title, gap }: { title: string; gap: CriterionGap }) {
  const percent = gap.maxPoints ? Math.min(100, (gap.score / gap.maxPoints) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs text-[#52647d]">
        <span>{title}</span>
        <span className="shrink-0 font-bold tabular-nums">
          {gap.score}/{gap.maxPoints}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={gap.maxPoints}
        aria-valuenow={gap.score}
        className="mt-1 h-2 overflow-hidden rounded-full bg-[#eaf0f7]"
      >
        <div className="h-full rounded-full bg-[#154a9b]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
