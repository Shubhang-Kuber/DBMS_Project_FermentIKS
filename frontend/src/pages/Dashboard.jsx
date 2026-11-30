import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorMsg, Status, fmtDate, dash } from '../components.jsx';

export default function Dashboard() {
  const [batches, setBatches] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  useEffect(() => { api.get('/batches').then(setBatches).catch((e) => setError(e.message)); }, []);

  return (
    <>
      <h1>Fermentation Batches</h1>
      <ErrorMsg error={error} />
      <table>
        <thead>
          <tr><th>ID</th><th>Product</th><th>Strain</th><th>Status</th><th>Start</th><th>Duration (h)</th><th>Last pH</th><th>Last temp °C</th></tr>
        </thead>
        <tbody>
          {batches.map((b) => (
            <tr key={b.batch_id} className="clickable" onClick={() => navigate(`/batches/${b.batch_id}`)}>
              <td>{b.batch_id}</td><td>{b.product_name}</td><td>{b.species_name}</td>
              <td><Status value={b.status} /></td><td>{fmtDate(b.start_date)}</td>
              <td>{dash(b.duration_hours)}</td><td>{dash(b.last_ph)}</td><td>{dash(b.last_temp_c)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
