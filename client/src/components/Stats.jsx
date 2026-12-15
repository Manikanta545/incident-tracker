export default function Stats({ stats }) {
  const s = stats.byStatus || {};
  const sev = stats.bySeverity || {};
  const cards = [
    ['Open', s.open || 0],
    ['Investigating', s.investigating || 0],
    ['Resolved', s.resolved || 0],
    ['Critical', sev.critical || 0],
  ];
  return (
    <div className="stats">
      {cards.map(([label, n]) => (
        <div className="stat" key={label}>
          <span className="stat-n">{n}</span>
          <span className="stat-l">{label}</span>
        </div>
      ))}
    </div>
  );
}
