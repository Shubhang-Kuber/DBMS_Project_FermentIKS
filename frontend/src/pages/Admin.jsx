import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { ErrorMsg, fmtDateTime } from '../components.jsx';

export default function Admin() {
  const [labs, setLabs] = useState([]);
  const [log, setLog] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/labs').then(setLabs).catch((e) => setError(e.message));
    api.get('/labs/audit-log').then(setLog).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <h1>Admin</h1>
      <ErrorMsg error={error} />
      <h2>Labs</h2>
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Access level</th><th>Created</th></tr></thead>
        <tbody>
          {labs.map((l) => (
            <tr key={l.lab_id}>
              <td>{l.lab_id}</td><td>{l.lab_name}</td><td>{l.email}</td>
              <td><span className={`badge badge-${l.access_level}`}>{l.access_level}</span></td>
              <td>{fmtDateTime(l.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Audit log (latest 100)</h2>
      <table>
        <thead><tr><th>Log ID</th><th>Lab</th><th>Table</th><th>Action</th><th>Changed at</th></tr></thead>
        <tbody>
          {log.map((r) => (
            <tr key={r.log_id}>
              <td>{r.log_id}</td><td>{r.lab_name ?? r.lab_id ?? '—'}</td><td>{r.table_name}</td><td>{r.action}</td><td>{fmtDateTime(r.changed_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
