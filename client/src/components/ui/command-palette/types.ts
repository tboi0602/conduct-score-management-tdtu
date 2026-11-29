export interface CommandPaletteItem {
  key: string;
  href: string;
  label: string;
  description?: string;
  hint: string;
}

export interface CommandPaletteGroup {
  key: string;
  title: string;
  items: CommandPaletteItem[];
}

export interface CommandPaletteLabels {
  placeholder: string;
  close: string;
  loading: string;
  empty: string;
}
