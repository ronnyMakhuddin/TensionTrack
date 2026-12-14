export function ScoreRing({ value, size = 112, label = "/100" }: { value: number; size?: number; label?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const color = value >= 75 ? "#10B981" : value >= 50 ? "#F59E0B" : "#F43F5E";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" className="stroke-secondary" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke={color}
          strokeDasharray={c} strokeDashoffset={c - (c * Math.max(0, Math.min(100, value))) / 100}
          style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-extrabold leading-none tabular-nums">{value}</span>
        <span className="text-[10px] font-semibold text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
