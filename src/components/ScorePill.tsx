/** Circular match indicator, like the "% match" ring on Jobright. */
export function ScorePill({ score, size = 52 }: { score: number; size?: number }) {
  const color = score >= 75 ? "#059669" : score >= 55 ? "#2557d6" : score >= 40 ? "#d97706" : "#9ca3af";
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title="How well this job fits your profile (0–100)" aria-label={`${score}% match`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-bold" style={{ fontSize: size * 0.3, color }}>{score}</span>
        <span className="text-[10px] text-muted mt-0.5">match</span>
      </div>
    </div>
  );
}
