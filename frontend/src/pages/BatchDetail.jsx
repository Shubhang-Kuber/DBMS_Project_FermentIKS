import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorMsg, Status, fmtDate, fmtDateTime, dash } from '../components.jsx';

export default function BatchDetail() {
  const { id } = useParams();
  const [batch, setBatch] = useState(null);
  const [readings, setReadings] = useState([]);
  const [sensory, setSensory] = useState(undefined); // undefined = loading, null = none logged
  const [rec, setRec] = useState(null);
  const [form, setForm] = useState({ ph_value: '', temperature_c: '' });
  const [error, setError] = useState('');

  const loadBatch = () => api.get(`/batches/${id}`).then(setBatch).catch((e) => setError(e.message));
  const loadReadings = () => api.get(`/readings/batch/${id}`).then(setReadings).catch((e) => setError(e.message));

  useEffect(() => {
    loadBatch();
    loadReadings();
    api.get(`/sensory/batch/${id}`).then(setSensory).catch((e) => {
      if (e.status === 404) setSensory(null); else setError(e.message);
    });
  }, [id]);

  const addReading = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/readings', {
        batch_id: Number(id),
        ph_value: Number(form.ph_value),
        temperature_c: Number(form.temperature_c),
      });
      setForm({ ph_value: '', temperature_c: '' });
      loadReadings();
      loadBatch(); // a trigger updates last_ph / last_temp_c on the batch
    } catch (err) { setError(err.message); }
  };

  const getRec = async () => {
    setError('');
    try { setRec(await api.get(`/batches/${id}/recommendation`)); } catch (err) { setError(err.message); }
  };

  if (!batch) return <ErrorMsg error={error} />;

  return (
    <>
      <h1>Batch #{batch.batch_id}</h1>
      <ErrorMsg error={error} />
      <div className="card">
        <dl className="kv">
          <dt>Product</dt><dd>{batch.product_name}</dd>
          <dt>Strain</dt><dd>{batch.species_name}</dd>
          <dt>Status</dt><dd><Status value={batch.status} /></dd>
          <dt>Start date</dt><dd>{fmtDate(batch.start_date)}</dd>
          <dt>Duration (h)</dt><dd>{dash(batch.duration_hours)}</dd>
          <dt>Last pH</dt><dd>{dash(batch.last_ph)}</dd>
          <dt>Last temp °C</dt><dd>{dash(batch.last_temp_c)}</dd>
          <dt>Last reading</dt><dd>{fmtDateTime(batch.last_reading_time)}</dd>
        </dl>
      </div>

      <h2>Sensor readings</h2>
      <table>
        <thead><tr><th>Reading ID</th><th>Time</th><th>pH</th><th>Temp °C</th></tr></thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.reading_id}>
              <td>{r.reading_id}</td><td>{fmtDateTime(r.reading_time)}</td><td>{r.ph_value}</td><td>{r.temperature_c}</td>
            </tr>
          ))}
          {!readings.length && <tr><td colSpan="4" className="muted">No readings yet.</td></tr>}
        </tbody>
      </table>
      <form className="inline card" onSubmit={addReading}>
        <label>pH
          <input type="number" step="0.1" min="0" max="14" value={form.ph_value}
            onChange={(e) => setForm({ ...form, ph_value: e.target.value })} required />
        </label>
        <label>Temperature °C
          <input type="number" step="0.1" value={form.temperature_c}
            onChange={(e) => setForm({ ...form, temperature_c: e.target.value })} required />
        </label>
        <button type="submit">Log reading</button>
      </form>

      <h2>Termination recommendation</h2>
      <button onClick={getRec}>Get termination recommendation</button>
      {rec && (
        <div className="card">
          <p><strong>{rec.recommendation}</strong></p>
          <dl className="kv">
            <dt>Ideal pH</dt><dd>{dash(rec.ideal_ph)}</dd>
            <dt>Last pH</dt><dd>{dash(rec.last_ph)}</dd>
            <dt>Hours elapsed</dt><dd>{dash(rec.hours_elapsed)}</dd>
            <dt>Est. hours remaining</dt><dd>{dash(rec.estimated_hours_remaining)}</dd>
          </dl>
        </div>
      )}

      <h2>Sensory profile</h2>
      {sensory === undefined ? null : sensory === null ? (
        <p className="muted">No sensory profile logged yet.</p>
      ) : (
        <div className="card">
          {Object.entries(sensory.attributes || {}).map(([k, v]) => (
            <div className="bar-row" key={k}>
              <span>{k}</span>
              <div className="bar-bg">
                <div className="bar-fill" style={{ width: `${Math.min(100, Math.max(0, Number(v) * 10))}%` }} />
              </div>
              <span>{v}/10</span>
            </div>
          ))}
          <p><strong>Tasting notes:</strong> {dash(sensory.tasting_notes)}</p>
        </div>
      )}
    </>
  );
}
