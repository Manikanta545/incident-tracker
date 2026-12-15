export default function IncidentList({ incidents, onStatus, onEdit, onDelete }) {
  if (!incidents.length) return <p className="empty">No incidents match. 🎉</p>;
  return (
    <ul className="list">
      {incidents.map((i) => (
        <li key={i._id} className="card incident">
          <div className="incident-head">
            <strong>{i.title}</strong>
            <span className={`badge sev-${i.severity}`}>{i.severity}</span>
          </div>
          <div className="meta">
            {i.service} · reported {new Date(i.createdAt).toLocaleString()}
            {i.resolvedAt && ` · resolved ${new Date(i.resolvedAt).toLocaleString()}`}
          </div>
          {i.description && <p>{i.description}</p>}
          <div className="row">
            <select value={i.status} onChange={(e) => onStatus(i, e.target.value)}>
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
            </select>
            <button className="ghost" onClick={() => onEdit(i)}>Edit</button>
            <button className="danger" onClick={() => onDelete(i)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
