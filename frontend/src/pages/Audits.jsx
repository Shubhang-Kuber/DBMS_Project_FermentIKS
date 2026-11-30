import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { ErrorMsg, fmtDateTime } from '../components.jsx';

export default function Audits() {
  const [audits, setAudits] = useState([]);
  const [form, setForm] = useState({ batch_id: '', pathogen_count: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.get('/audits').then(setAudits).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null);
    try {
      setResult(await api.post('/audits', {
        batch_id: Number(form.batch_id),
        pathogen_count: Number(form.pathogen_count),
      }));
      setForm({ batch_id: '', pathogen_count: '' });
      load();
    } catch (err) { setError(err.message); }
  };

  return (
    <>
      <h1>Safety Audits</h1>
      <ErrorMsg error={error} />
      <table>
        <thead><tr><th>Audit ID</th><th>Batch</th><th>Lab</th><th>Pathogen count</th><th>Date</th></tr></thead>
        <tbody>
          {audits.map((a) => (
            <tr key={a.audit_id} className={a.pathogen_count > 1000 ? 'danger' : ''}>
              <td>{a.audit_id}</td><td>{a.batch_id}</td><td>{a.lab_name}</td><td>{a.pathogen_count}</td><td>{fmtDateTime(a.audit_date)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>File a new audit</h2>
      <form className="inline card" onSubmit={submit}>
        <label>Batch ID
          <input type="number" min="1" value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })} required />
        </label>
        <label>Pathogen count
          <input type="number" min="0" value={form.pathogen_count} onChange={(e) => setForm({ ...form, pathogen_count: e.target.value })} required />
        </label>
        <button type="submit">Submit audit</button>
      </form>
      {result && (result.isolated
        ? <div className="banner-danger">This batch has been automatically isolated (batch #{result.batch_id}, pathogen count {result.pathogen_count}).</div>
        : <div className="success">Audit filed. Batch #{result.batch_id} status: {result.batch_status}, not isolated.</div>)}
    </>
  );
}
