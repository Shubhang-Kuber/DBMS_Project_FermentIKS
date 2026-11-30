import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getLab } from '../api/client.js';
import { ErrorMsg, dash, fmtDateTime } from '../components.jsx';

export default function StrainDetail() {
  const { id } = useParams();
  const [strain, setStrain] = useState(null);
  const [form, setForm] = useState(null);
  const [showFull, setShowFull] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const level = getLab()?.access_level;
  const canEdit = level === 'verified' || level === 'admin';

  const load = () =>
    api.get(`/strains/${id}/full`).then((s) => {
      setStrain(s);
      setForm({
        species_name: s.species_name ?? '',
        ideal_pH: s.ideal_pH ?? '',
        optimal_temp_c: s.optimal_temp_c ?? '',
        is_gi_protected: !!s.is_gi_protected,
      });
    }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  const save = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      await api.put(`/strains/${id}`, {
        species_name: form.species_name,
        ideal_pH: form.ideal_pH === '' ? null : Number(form.ideal_pH),
        optimal_temp_c: form.optimal_temp_c === '' ? null : Number(form.optimal_temp_c),
        is_gi_protected: form.is_gi_protected,
      });
      setMsg('Strain updated (the change is recorded in Audit_Log by a trigger).');
      load();
    } catch (err) { setError(err.message); }
  };

  if (!strain) return <ErrorMsg error={error} />;
  const g = strain.genomic_sequence;
  const seq = g?.sequence || '';
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <h1>Strain #{strain.strain_id}: {strain.species_name}</h1>
      <ErrorMsg error={error} />
      {msg && <div className="success">{msg}</div>}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Strain record (MySQL)</h2>
        {canEdit ? (
          <form className="inline" onSubmit={save}>
            <label>Species name<input value={form.species_name} onChange={set('species_name')} required /></label>
            <label>Ideal pH<input type="number" step="0.1" value={form.ideal_pH} onChange={set('ideal_pH')} /></label>
            <label>Optimal temp °C<input type="number" step="0.1" value={form.optimal_temp_c} onChange={set('optimal_temp_c')} /></label>
            <label>GI protected
              <input type="checkbox" checked={form.is_gi_protected} onChange={(e) => setForm({ ...form, is_gi_protected: e.target.checked })} />
            </label>
            <button type="submit">Save changes</button>
          </form>
        ) : (
          <>
            <dl className="kv">
              <dt>Species name</dt><dd>{strain.species_name}</dd>
              <dt>Ideal pH</dt><dd>{dash(strain.ideal_pH)}</dd>
              <dt>Optimal temp °C</dt><dd>{dash(strain.optimal_temp_c)}</dd>
              <dt>GI protected</dt><dd>{strain.is_gi_protected ? 'Yes' : 'No'}</dd>
            </dl>
            <p className="muted">Editing requires a verified or admin lab.</p>
          </>
        )}
        <dl className="kv" style={{ marginTop: 12 }}>
          <dt>Managing lab ID</dt><dd>{dash(strain.managing_lab_id)}</dd>
          <dt>GI region tags</dt>
          <dd>{strain.gi_region_tags.length ? strain.gi_region_tags.map((t) => <span key={t} className="chip">{t}</span>) : '—'}</dd>
        </dl>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Genomics (MongoDB)</h2>
        {!g ? <p className="muted">No genomic sequence on file for this strain.</p> : (
          <>
            <div className="seq">{showFull || seq.length <= 80 ? seq : `${seq.slice(0, 80)}…`}</div>
            {seq.length > 80 && (
              <button className="link" onClick={() => setShowFull(!showFull)}>
                {showFull ? 'Hide full sequence' : 'Show full sequence'}
              </button>
            )}
            <dl className="kv" style={{ marginTop: 10 }}>
              <dt>Length (bp)</dt><dd>{dash(g.length_bp)}</dd>
              <dt>Sequencing method</dt><dd>{dash(g.sequencing_method)}</dd>
              <dt>Notes</dt><dd>{dash(g.notes)}</dd>
              <dt>Updated</dt><dd>{fmtDateTime(g.updated_at)}</dd>
            </dl>
          </>
        )}
      </div>
    </>
  );
}
