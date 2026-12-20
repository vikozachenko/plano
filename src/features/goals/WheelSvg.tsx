// A real wheel: one coloured sector per life area, filled from the centre up to its score.
type A = { id: string; name: string; emoji: string | null; color: string | null };

const CX = 230, CY = 205, R = 140;
const pt = (r: number, a: number) => [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
const sector = (r: number, a0: number, a1: number) => {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${CX} ${CY} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
};

export function WheelSvg({ areas, scores, prev, onPick, max = 10 }: {
  areas: A[]; scores: number[]; prev?: number[]; onPick?: (areaId: string) => void; max?: number;
}) {
  const n = Math.max(areas.length, 1);
  const step = (Math.PI * 2) / n;
  const avg = areas.length ? scores.reduce((s, v) => s + v, 0) / areas.length : 0;
  return (
    <svg viewBox="0 0 460 410" className="mx-auto block h-auto w-full max-w-[520px]" role="img">
      {[1, 2, 3, 4, 5].map((k) => <circle key={k} cx={CX} cy={CY} r={(R * k) / 5} fill={k === 5 ? "var(--glass)" : "none"} stroke="var(--line)" strokeWidth={1} />)}
      {areas.map((a, i) => {
        const a0 = -Math.PI / 2 + i * step + 0.018, a1 = -Math.PI / 2 + (i + 1) * step - 0.018, am = (a0 + a1) / 2;
        const color = a.color ?? "#52a2ff";
        const s = Math.max(0, Math.min(max, scores[i] ?? 0));
        const [lx, ly] = pt(R + 12, am);
        const cos = Math.cos(am);
        const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
        const name = a.name.length > 13 ? a.name.slice(0, 12) + "…" : a.name;
        const [vx, vy] = pt(Math.max(22, (R * s) / max - 13), am);
        return (
          <g key={a.id} className={onPick ? "cursor-pointer" : undefined} onClick={() => onPick?.(a.id)}>
            <path d={sector(R, a0, a1)} fill={color} fillOpacity={0.09} />
            {prev && prev[i] > 0 && <path d={sector((R * prev[i]) / max, a0, a1)} fill="none" stroke={color} strokeOpacity={0.55} strokeDasharray="4 3" strokeWidth={1.4} />}
            {s > 0 && <path d={sector((R * s) / max, a0, a1)} fill={color} fillOpacity={0.72} stroke="var(--glass-strong)" strokeWidth={1} />}
            {s >= 2 && <text x={vx} y={vy} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700} fill="#fff" style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,.18)" strokeWidth={2.5}>{Number.isInteger(s) ? s : s.toFixed(1)}</text>}
            <text x={lx} y={ly - 7} textAnchor={anchor} fontSize={16} dominantBaseline="central">{a.emoji ?? ""}</text>
            <text x={lx} y={ly + 9} textAnchor={anchor} fontSize={12} fontWeight={600} fill="var(--ink)" dominantBaseline="central">{name}</text>
          </g>
        );
      })}
      <circle cx={CX} cy={CY} r={17} fill="var(--glass-strong)" stroke="var(--line)" />
      <text x={CX} y={CY} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700} fill="var(--ink)">{avg ? avg.toFixed(1) : "–"}</text>
    </svg>
  );
}
