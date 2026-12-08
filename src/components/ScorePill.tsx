export function ScorePill({ score }: { score: number }) {
  const c = score >= 75 ? "bg-emerald-600" : score >= 55 ? "bg-blue-600" : score >= 40 ? "bg-amber-600" : "bg-zinc-500";
  return <span className={`inline-flex items-center justify-center rounded-lg text-white font-bold w-11 h-11 text-base ${c}`} title="Match score (0-100)">{score}</span>;
}
