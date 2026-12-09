const COLORS = {
  green: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800",
  yellow: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800",
  red: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-800",
  blue: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-800",
  purple: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-900/40 dark:text-violet-200 dark:border-violet-800",
  gray: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
} as const;
export type BadgeColor = keyof typeof COLORS;

export function Badge({ color = "gray", children, title }: { color?: BadgeColor; children: React.ReactNode; title?: string }) {
  return <span title={title} className={`inline-flex items-center gap-1 border rounded-full px-2.5 py-0.5 text-[12.5px] font-medium whitespace-nowrap ${COLORS[color]}`}>{children}</span>;
}
