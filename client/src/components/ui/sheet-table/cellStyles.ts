/**
 * Background and marker classes for SheetTable body cells.
 *
 * Sticky cells need an opaque background of their own, so each cell gets exactly one
 * background per state. Stacking two background utilities would let the sticky white
 * override the selected or active colour.
 */

export interface SheetCellState {
  sticky?: "left" | "right";
  isSelected?: boolean;
  isAnchor?: boolean;
  isRowActive?: boolean;
}

const STICKY_CLASS = {
  left: "md:sticky md:left-0 md:z-[1] md:shadow-[3px_0_5px_-4px_rgba(15,23,42,0.12)]",
  right: "sticky right-0 z-[1] shadow-[-3px_0_5px_-4px_rgba(15,23,42,0.12)]",
};

function backgroundClass({ sticky, isSelected, isRowActive }: SheetCellState) {
  if (isSelected) return "bg-[#d9e4f6]";
  if (isRowActive) return "bg-[#e8eefa]";
  if (sticky) return "bg-white group-hover/row:bg-slate-50";
  return "";
}

export function sheetCellClass(state: SheetCellState) {
  return [
    state.sticky ? STICKY_CLASS[state.sticky] : "",
    backgroundClass(state),
    state.isAnchor ? "ring-2 ring-inset ring-[#154a9b]" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Left bar on the first cell of a row: shown on hover, kept while the row is open. */
export function sheetRowClass(isRowActive: boolean) {
  return isRowActive
    ? "[&>td:first-child]:shadow-[inset_4px_0_0_0_#154a9b]"
    : "hover:bg-slate-50 hover:[&>td:first-child]:shadow-[inset_3px_0_0_0_#154a9b]";
}
