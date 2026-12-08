const PALETTE = ["#2557d6", "#0f766e", "#7c3aed", "#b45309", "#be123c", "#0369a1", "#4d7c0f", "#a21caf"];

export function CompanyAvatar({ name, size = 44 }: { name: string; size?: number }) {
  let hash = 7;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div aria-hidden className="shrink-0 rounded-xl flex items-center justify-center font-bold text-white" style={{ width: size, height: size, background: PALETTE[hash % PALETTE.length], fontSize: size * 0.42 }}>
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}
