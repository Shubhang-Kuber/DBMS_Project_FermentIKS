import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorMsg, dash } from '../components.jsx';

export default function Strains() {
  const [strains, setStrains] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  useEffect(() => { api.get('/strains').then(setStrains).catch((e) => setError(e.message)); }, []);

  return (
    <>
      <h1>Microbial Strains</h1>
      <ErrorMsg error={error} />
      <table>
        <thead>
          <tr><th>ID</th><th>Species</th><th>Ideal pH</th><th>Optimal temp °C</th><th>GI protected</th><th>GI regions</th><th>Managing lab</th></tr>
        </thead>
        <tbody>
          {strains.map((s) => (
            <tr key={s.strain_id} className="clickable" onClick={() => navigate(`/strains/${s.strain_id}`)}>
              <td>{s.strain_id}</td><td>{s.species_name}</td><td>{dash(s.ideal_pH)}</td><td>{dash(s.optimal_temp_c)}</td>
              <td>{s.is_gi_protected ? 'Yes' : 'No'}</td>
              <td>{(s.gi_region_tags || []).map((t) => <span key={t} className="chip">{t}</span>)}</td>
              <td>{dash(s.managing_lab_name)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
