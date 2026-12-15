import { useEffect, useState } from 'react';

const EMPTY = { title: '', service: '', description: '', severity: 'medium' };

export default function IncidentForm({ editing, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(editing ? { ...EMPTY, ...editing } : EMPTY);
    setErrors([]);
  }, [editing]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const problems = [];
    if (form.title.trim().length < 3) problems.push('Title must be at least 3 characters');
    if (!form.service.trim()) problems.push('Affected service is required');
    if (problems.length) return setErrors(problems);

    setBusy(true);
    try {
      await onSubmit({
        title: form.title,
        service: form.service,
        description: form.description,
        severity: form.severity,
      });
      setForm(EMPTY);
      setErrors([]);
    } catch (err) {
      setErrors(err.details?.length ? err.details : [err.message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>{editing ? 'Edit incident' : 'Report incident'}</h2>
      <input placeholder="Title" value={form.title} onChange={set('title')} maxLength={120} />
      <input placeholder="Affected service (e.g. payments-api)" value={form.service} onChange={set('service')} />
      <textarea placeholder="Description (optional)" rows={3} value={form.description} onChange={set('description')} maxLength={1000} />
      <select value={form.severity} onChange={set('severity')}>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="critical">Critical</option>
      </select>
      {errors.length > 0 && (
        <ul className="errors">{errors.map((m) => <li key={m}>{m}</li>)}</ul>
      )}
      <div className="row">
        <button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create'}</button>
        {editing && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
