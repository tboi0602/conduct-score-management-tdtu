import { RANKINGS } from "@/components/admin/score-gaps/rankings";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import type { SelectOption } from "@/components/ui/CustomSelect";
import type { ScoreGapFilterState } from "@/hooks/score-gap/useScoreGapFilters";
import { scoreGapMessages, type Locale } from "@/i18n";
import type { ConductScoreRanking } from "@/types/conduct-score";

type FilterSelect = {
  key: string;
  value: string;
  placeholder: string;
  options: SelectOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
};

const toOption = (item: { id: string; code: string; name: string }): SelectOption => ({
  value: item.id,
  label: `${item.code} — ${item.name}`,
});

const toRanking = (value: string) => (value || undefined) as ConductScoreRanking | undefined;

export function scoreGapFilterOptions(
  state: ScoreGapFilterState,
  locale: Locale,
  criteria?: Array<{ id: string; title: string }>,
): FilterSelect[] {
  const t = scoreGapMessages[locale];
  const { selected, update } = state;
  const rankingOptions = RANKINGS.map((value) => ({ value, label: rankingLabel(value, locale) }));
  const selects: FilterSelect[] = [
    {
      key: "major",
      value: selected.majorId ?? "",
      placeholder: t.allMajors,
      options: state.majors.map(toOption),
      disabled: !state.majors.length,
      onChange: (value) => update({ majorId: value || undefined, classId: undefined }),
    },
    {
      key: "class",
      value: selected.classId ?? "",
      placeholder: t.allClasses,
      options: state.classes.map(toOption),
      disabled: !selected.majorId,
      onChange: (value) => update({ classId: value || undefined }),
    },
    {
      key: "ranking",
      value: selected.ranking ?? "",
      placeholder: t.allRankings,
      options: rankingOptions,
      onChange: (value) => update({ ranking: toRanking(value) }),
    },
    {
      key: "target",
      value: selected.target ?? "",
      placeholder: t.target,
      options: rankingOptions.filter((option) => option.value !== "POOR"),
      onChange: (value) => update({ target: toRanking(value) }),
    },
  ];
  if (state.canFilterAllFaculties) {
    selects.unshift({
      key: "faculty",
      value: selected.facultyId ?? "",
      placeholder: t.allFaculties,
      options: state.faculties.map(toOption),
      onChange: (value) =>
        update({ facultyId: value || undefined, majorId: undefined, classId: undefined }),
    });
  }
  if (criteria) {
    selects.push({
      key: "criteria",
      value: selected.criteriaId ?? "",
      placeholder: t.allCriteria,
      options: criteria.map((item) => ({ value: item.id, label: item.title })),
      onChange: (value) => update({ criteriaId: value || undefined }),
    });
  }
  return selects;
}
