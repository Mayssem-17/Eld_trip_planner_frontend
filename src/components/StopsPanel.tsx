import "./StopsPanel.css";

type Segment = { start: string; end: string; status: string };

export default function StopsPanel({ segments }: { segments: Segment[] }) {
  if (!segments?.length) {
    return <div className="stops-panel">No trip planned yet.</div>;
  }

  return (
    <div className="stops-panel">
      <h2>Trip Segments</h2>
      <ul>
        {segments.map((s, i) => (
          <li key={i} className="stop-item">
            <div className="status">{s.status}</div>
            <div className="time">
              {new Date(s.start).toLocaleTimeString()} → {new Date(s.end).toLocaleTimeString()}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
