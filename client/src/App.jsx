import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Stats from './components/Stats.jsx';
import Filters from './components/Filters.jsx';
import IncidentForm from './components/IncidentForm.jsx';
import IncidentList from './components/IncidentList.jsx';

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState({});
  const [filters, setFilters] = useState({ q: '', status: '', severity: '' });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([api.list(filters), api.stats()]);
      setIncidents(list);
      setStats(s);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not reach the server');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounce so typing in search doesn't fire a request per keystroke
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const guard = (fn) => async (...args) => {
    try {
      await fn(...args);
      await load();
    } catch (err) {
      if (err.details) throw err; // let the form display validation errors
      setError(err.message);
    }
  };

  const handleSubmit = guard(async (data) => {
    if (editing) {
      await api.update(editing._id, data);
      setEditing(null);
    } else {
      await api.create(data);
    }
  });
  const handleStatus = guard((incident, status) => api.update(incident._id, { status }));
  const handleDelete = guard(async (incident) => {
    if (window.confirm(`Delete "${incident.title}"?`)) await api.remove(incident._id);
  });

  return (
    <main className="container">
      <h1>🚨 Incident Tracker</h1>
      <p className="sub">Log, triage and resolve production incidents.</p>
      <Stats stats={stats} />
      {error && <div className="banner">{error}</div>}
      <div className="layout">
        <IncidentForm editing={editing} onSubmit={handleSubmit} onCancel={() => setEditing(null)} />
        <section>
          <Filters filters={filters} onChange={setFilters} />
          {loading ? <p>Loading…</p> : (
            <IncidentList incidents={incidents} onStatus={handleStatus} onEdit={setEditing} onDelete={handleDelete} />
          )}
        </section>
      </div>
    </main>
  );
}
