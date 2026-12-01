export const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];
export const TEXT_COLORS = ["#102a50", "#154a9b", "#bd3343", "#1f7a4d", "#7c3aed", "#b45309"];
export const HEADING_LEVELS = [1, 2, 3] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type UrlDialogKind = "link" | "image" | null;
