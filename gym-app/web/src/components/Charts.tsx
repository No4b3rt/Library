import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { locale, t } from '../lib/i18n';

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Rounded "nice" ticks from 0 (or min) to max. */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (max === min) max = min + 1;
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return ticks;
}

const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });

export interface Point {
  label: string; // x label (e.g. date)
  value: number;
}

const PAD = { top: 12, right: 12, bottom: 24, left: 40 };

/** Single-series line: 2px line, 8px markers, crosshair + tooltip on hover/touch, optional table view. */
export function LineChart({ points, format, height = 180, table }: { points: Point[]; format: (v: number) => string; height?: number; table?: { label: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const { ticks, x, y } = useMemo(() => {
    const values = points.map((p) => p.value);
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = (hi - lo) * 0.15 || hi * 0.1 || 1;
    const ticks = niceTicks(Math.max(0, lo - pad), hi + pad);
    const t0 = ticks[0];
    const t1 = ticks.at(-1)!;
    const innerW = width - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;
    return {
      ticks,
      x: (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW),
      y: (v: number) => PAD.top + innerH - ((v - t0) / (t1 - t0)) * innerH,
    };
  }, [points, width, height]);

  if (points.length === 0) return <div className="empty small">{t('Brak danych do wykresu')}</div>;

  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  const onMove = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect();
    const px = clientX - rect.left;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    setHover(best);
  };
  const labelEvery = Math.ceil(points.length / Math.max(1, Math.floor((width - PAD.left) / 70)));

  return (
    <div>
      <div className="chart" ref={ref} onPointerMove={(e) => onMove(e.clientX)} onPointerDown={(e) => onMove(e.clientX)} onPointerLeave={() => setHover(null)} style={{ touchAction: 'pan-y' }}>
        <svg height={height} role="img" aria-label={table?.label}>
          <g className="grid">{ticks.map((t) => <line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />)}</g>
          <g className="axis">
            {ticks.map((t) => <text key={t} x={PAD.left - 6} y={y(t) + 4} textAnchor="end">{compact.format(t)}</text>)}
            {points.map((p, i) => (i % labelEvery === 0 || i === points.length - 1) && (i === points.length - 1 || points.length - 1 - i >= labelEvery / 2) ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor="middle">{p.label}</text>
            ) : null)}
          </g>
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={height - PAD.bottom} stroke="var(--text-muted)" strokeDasharray="3 3" />}
          <path d={path} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle key={i} cx={x(i)} cy={y(p.value)} r={hover === i ? 6 : 4} fill="var(--series-1)" stroke="var(--surface-1)" strokeWidth={2} />
          ))}
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: Math.min(Math.max(x(hover), 60), width - 60), top: y(points[hover].value) }}>
            <span className="muted">{points[hover].label}</span> · <b>{format(points[hover].value)}</b>
          </div>
        )}
      </div>
      {table && <TableToggle show={showTable} setShow={setShowTable} rows={points.map((p) => [p.label, format(p.value)])} head={['', table.label]} />}
    </div>
  );
}

/**
 * Column chart with per-bar tooltip; bars separated by a 2px+ gap, rounded at the data end.
 * `axis` relabels the scale in a bigger unit (e.g. seconds as hours).
 * With `stack` each bar also carries `extra`, drawn on top of `value`; scale, tooltip and table then show the sum and both parts.
 */
export function BarChart({ bars, format, height = 160, table, axis, stack }: { bars: { label: string; value: number; extra?: number; tip?: string }[]; format: (v: number) => string; height?: number; table?: { label: string }; axis?: { unit: number; suffix: string }; stack?: { base: string; extra: string; color: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const sum = (b: { value: number; extra?: number }) => b.value + (stack ? (b.extra ?? 0) : 0);
  const max = Math.max(...bars.map(sum), 0);
  const unit = axis?.unit ?? 1;
  const ticks = niceTicks(0, max / unit || 1, 3).map((t) => t * unit);
  const top = ticks.at(-1)!;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(1, bars.length);
  const bw = Math.max(4, Math.min(28, slot - 4));
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const labelEvery = Math.ceil(bars.length / Math.max(1, Math.floor(innerW / 44)));

  return (
    <div>
      <div className="chart" ref={ref} onPointerLeave={() => setHover(null)}>
        <svg height={height}>
          <g className="grid">{ticks.map((t) => <line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />)}</g>
          <g className="axis">
            {ticks.map((t) => <text key={t} x={PAD.left - 6} y={y(t) + 4} textAnchor="end">{compact.format(t / unit)}{axis?.suffix}</text>)}
            {bars.map((b, i) => (i % labelEvery === 0 ? <text key={i} x={PAD.left + slot * i + slot / 2} y={height - 6} textAnchor="middle">{b.label}</text> : null))}
          </g>
          {bars.map((b, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const x0 = cx - bw / 2;
            const floor = PAD.top + innerH;
            const extra = stack ? (b.extra ?? 0) : 0;
            const total = sum(b);
            const gap = b.value > 0 && extra > 0 ? 2 : 0;
            const column = (bottom: number, h: number, round: boolean) => {
              const r = round ? Math.min(4, bw / 2, h) : 0;
              const y0 = bottom - h;
              return `M${x0},${bottom} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + bw - r} Q${x0 + bw},${y0} ${x0 + bw},${y0 + r} V${bottom} Z`;
            };
            const baseH = b.value > 0 ? Math.max(2, floor - y(b.value)) : 0;
            const extraH = extra > 0 ? Math.max(2, floor - y(total) - baseH - gap) : 0;
            const opacity = hover === null || hover === i ? 1 : 0.55;
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={innerH} fill="transparent" />
                {baseH > 0 && <path d={column(floor, baseH, extraH === 0)} fill="var(--series-1)" opacity={opacity} />}
                {extraH > 0 && <path d={column(floor - baseH - gap, extraH, true)} fill={stack!.color} opacity={opacity} />}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: Math.min(Math.max(PAD.left + slot * hover + slot / 2, stack ? 100 : 70), width - (stack ? 100 : 70)), top: y(sum(bars[hover])) }}>
            <span className="muted">{bars[hover].tip ?? bars[hover].label}</span> · <b>{format(sum(bars[hover]))}</b>
            {stack && <div className="muted">{stack.base}: {format(bars[hover].value)}</div>}
            {stack && <div className="muted">{stack.extra}: {format(bars[hover].extra ?? 0)}</div>}
          </div>
        )}
      </div>
      {stack && (
        <div className="small muted row" style={{ gap: 14, flexWrap: 'wrap' }}>
          <span className="row" style={{ gap: 6 }}><span aria-hidden className="legenda" style={{ background: 'var(--series-1)' }} />{stack.base}</span>
          <span className="row" style={{ gap: 6 }}><span aria-hidden className="legenda" style={{ background: stack.color }} />{stack.extra}</span>
        </div>
      )}
      {table && (stack
        ? <TableToggle show={showTable} setShow={setShowTable} rows={bars.map((b) => [b.tip ?? b.label, format(sum(b)), format(b.value), format(b.extra ?? 0)])} head={['', table.label, stack.base, stack.extra]} />
        : <TableToggle show={showTable} setShow={setShowTable} rows={bars.map((b) => [b.tip ?? b.label, format(b.value)])} head={['', table.label]} />)}
    </div>
  );
}

function TableToggle({ show, setShow, rows, head }: { show: boolean; setShow: (b: boolean) => void; rows: ReactNode[][]; head: string[] }) {
  return (
    <>
      <button className="btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => setShow(!show)}>{show ? t('Ukryj tabelę') : t('Pokaż tabelę')}</button>
      {show && (
        <table className="data-table">
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      )}
    </>
  );
}
