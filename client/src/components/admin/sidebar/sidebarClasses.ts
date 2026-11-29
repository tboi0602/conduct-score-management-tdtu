export const sidebarGroupClass = (collapsed: boolean, active: boolean) =>
  `group relative flex min-h-11 w-full items-center rounded-lg text-sm font-semibold transition-all duration-200 active:scale-[.98] ${collapsed ? "justify-center px-0" : "gap-3 px-3"} ${active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`;

export const sidebarLinkClass = (collapsed: boolean, active: boolean) =>
  `group relative flex min-h-11 w-full items-center rounded-lg text-sm font-semibold transition-all duration-200 active:scale-[.98] ${collapsed ? "justify-center px-0" : "gap-3 px-3"} ${active ? "bg-white text-[#154273]" : "text-white/80 hover:bg-white/10 hover:text-white"}`;

export const sidebarSubLinkClass = (active: boolean) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-white text-[#154273]" : "text-white/75 hover:bg-white/15 hover:text-white"}`;
