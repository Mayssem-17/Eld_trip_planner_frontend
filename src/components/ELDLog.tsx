import "./ELDLog.css";

type Segment = { start: string; end: string; status: string };
type Remark = { time: string; label: string; city?: string; state?: string };

const LANES = ["OFF_DUTY", "SLEEPER", "DRIVING", "ON_DUTY"] as const;

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function ELDLog({
  segments,
  remarks = [],
  recentFirst = true,
  carrier,
  officeAddress,
  truckNumber,
  coDriver,
  shippingDoc,
  driverSignature,
}: {
  segments: Segment[];
  remarks?: Remark[];
  recentFirst?: boolean;
  carrier?: string;
  officeAddress?: string;
  truckNumber?: string;
  coDriver?: string;
  shippingDoc?: string;
  driverSignature?: string;
}) {
  if (!segments?.length) return null;

  const byDay: Record<string, Segment[]> = {};
  for (const s of segments) {
    const a = new Date(s.start);
    const b = new Date(s.end);
    if (dayKey(a) === dayKey(b)) {
      (byDay[dayKey(a)] ||= []).push(s);
    } else {
      const midnight = new Date(a);
      midnight.setHours(24, 0, 0, 0);
      (byDay[dayKey(a)] ||= []).push({
        start: s.start,
        end: midnight.toISOString(),
        status: s.status,
      });
      (byDay[dayKey(b)] ||= []).push({
        start: dayKey(b) + "T00:00:00",
        end: s.end,
        status: s.status,
      });
    }
  }

  const days = Object.keys(byDay).sort((a, b) =>
    recentFirst ? (a < b ? 1 : -1) : (a > b ? 1 : -1)
  );

  return (
    <div className="log-container">
      {days.map((day) => (
        <div key={day} className="log-day">
          {/* HEADER */}
          <div className="log-header">
            <h3 className="log-title">Driver’s Daily Log — {day}</h3>
            <div><b>Carrier:</b> {carrier || "____"}</div>
            <div><b>Main Office Address:</b> {officeAddress || "____"}</div>
            <div><b>Truck/Trailer #:</b> {truckNumber || "____"}</div>
          </div>

      
          <SvgLog segments={byDay[day]} remarks={remarks} />

          {/* FOOTER */}
          <LogFooter
            segments={byDay[day]}
            coDriver={coDriver}
            shippingDoc={shippingDoc}
            driverSignature={driverSignature}
          />
        </div>
      ))}
    </div>
  );
}

function SvgLog({
  segments,
  remarks = [],
}: {
  segments: Segment[];
  remarks?: Remark[];
}) {
  const W = 1200;
  const H = 420;
  const gridLeft = 120;
  const gridRight = 40;
  const gridTop = 40;
  const gridBottom = 70;

  const laneHeight = (H - gridTop - gridBottom) / LANES.length;

  const xAt = (iso: string) => {
    const d = new Date(iso);
    const mins = d.getHours() * 60 + d.getMinutes();
    return gridLeft + (mins / 1440) * (W - gridLeft - gridRight);
  };
  const yAt = (status: string) =>
    gridTop + (LANES.indexOf(status as any) * laneHeight);

  const drawn = segments.map((s, i) => {
    const x1 = xAt(s.start);
    const x2 = xAt(s.end);
    const y = yAt(s.status);
    const prev = i > 0 ? segments[i - 1] : undefined;
    const connector =
      prev && prev.status !== s.status
        ? { x: xAt(s.start), y1: yAt(prev.status), y2: y }
        : undefined;
    return { x1, x2, y, connector };
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height={H}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Outer box */}
      <rect
        x={gridLeft}
        y={gridTop}
        width={W - gridLeft - gridRight}
        height={H - gridTop - gridBottom}
        fill="#fff"
        stroke="#111827"
        strokeWidth={2}
      />

      {/* Horizontal lane lines */}
      {LANES.map((_, i) => {
        const y = gridTop + i * laneHeight;
        return (
          <line
            key={i}
            x1={gridLeft}
            x2={W - gridRight}
            y1={y}
            y2={y}
            stroke="#111827"
            strokeWidth={2}
          />
        );
      })}

      {/* Vertical hour lines */}
      {Array.from({ length: 25 }, (_, i) => {
        const x = gridLeft + (i * (W - gridLeft - gridRight)) / 24;
        return (
          <line
            key={i}
            x1={x}
            x2={x}
            y1={gridTop}
            y2={H - gridBottom}
            stroke={i % 6 === 0 ? "#111827" : "#d1d5db"}
            strokeWidth={i % 6 === 0 ? 2 : 1}
          />
        );
      })}

      {/* Hour labels */}
      {Array.from({ length: 25 }, (_, i) => {
        const x = gridLeft + (i * (W - gridLeft - gridRight)) / 24;
        let label: string | number = i;
        if (i === 0) label = "Midnight";
        else if (i === 12) label = "Noon";
        return (
          <text
            key={i}
            x={x}
            y={gridTop - 10}
            fontSize={12}
            textAnchor="middle"
            fill="#111827"
          >
            {label}
          </text>
        );
      })}

      {/* Lane labels */}
      {["Off Duty", "Sleeper Berth", "Driving", "On Duty (Not Driving)"].map(
        (t, i) => (
          <text
            key={t}
            x={20}
            y={gridTop + (i + 0.5) * laneHeight}
            fontSize={14}
            fontWeight={600}
            fill="#111827"
            dominantBaseline="middle"
          >
            {t}
          </text>
        )
      )}

      {/* Segments */}
      {drawn.map((s, i) => (
        <g key={i}>
          {s.connector && (
            <line
              x1={s.connector.x}
              y1={s.connector.y1}
              x2={s.connector.x}
              y2={s.connector.y2}
              stroke="#2563eb"
              strokeWidth={3}
            />
          )}
          <line
            x1={s.x1}
            y1={s.y}
            x2={s.x2}
            y2={s.y}
            stroke="#2563eb"
            strokeWidth={3}
          />
        </g>
      ))}

      {/* Remarks row */}
      <line
        x1={gridLeft}
        x2={W - gridRight}
        y1={H - gridBottom}
        y2={H - gridBottom}
        stroke="#111827"
        strokeWidth={2}
      />
      <text
        x={20}
        y={H - gridBottom + 20}
        fontSize={14}
        fontWeight={600}
        fill="#111827"
      >
        Remarks
      </text>

      {/* Remarks labels */}
      {remarks?.map((r, i) => {
        const x = xAt(r.time);
        return (
          <text
            key={i}
            x={x}
            y={H - gridBottom + 35}
            fontSize={12}
            fill="#2563eb"
            textAnchor="middle"
          >
            {r.label}
            {r.city && r.state ? ` (${r.city}, ${r.state})` : ""}
          </text>
        );
      })}
    </svg>
  );
}

function LogFooter({
  segments,
  coDriver,
  shippingDoc,
  driverSignature,
}: {
  segments: Segment[];
  coDriver?: string;
  shippingDoc?: string;
  driverSignature?: string;
}) {
  // compute total hours per duty status
  const totals: Record<string, number> = {
    OFF_DUTY: 0,
    SLEEPER: 0,
    DRIVING: 0,
    ON_DUTY: 0,
  };
  segments.forEach((s) => {
    const mins =
      (new Date(s.end).getTime() - new Date(s.start).getTime()) / 60000;
    totals[s.status] += mins / 60;
  });
  const totalHours = Object.values(totals).reduce((a, b) => a + b, 0);

  return (
    <div className="log-footer">
      <div><b>Driver’s Signature:</b> {driverSignature || "____"}</div>
      <div><b>Co-driver:</b> {coDriver || "____"}</div>
      <div><b>Shipping Doc #:</b> {shippingDoc || "____"}</div>
      <div>
        <b>Totals →</b> Off Duty: {totals.OFF_DUTY.toFixed(2)} | Sleeper:{" "}
        {totals.SLEEPER.toFixed(2)} | Driving: {totals.DRIVING.toFixed(2)} | On
        Duty (Not Driving): {totals.ON_DUTY.toFixed(2)} | <b>Total: {totalHours.toFixed(2)} (must = 24)</b>
      </div>
    </div>
  );
}
