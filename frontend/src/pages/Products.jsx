import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { ErrorMsg, dash } from '../components.jsx';

const EMPTY = { product_name: '', region: '', primary_ingredient: '' };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const load = () => api.get('/products').then(setProducts).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/products', form);
      setForm(EMPTY);
      load();
    } catch (err) { setError(err.message); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <h1>Products</h1>
      <ErrorMsg error={error} />
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Region</th><th>Primary ingredient</th></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.product_id}>
              <td>{p.product_id}</td><td>{p.product_name}</td><td>{dash(p.region)}</td><td>{dash(p.primary_ingredient)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Add product</h2>
      <form className="inline card" onSubmit={submit}>
        <label>Product name<input value={form.product_name} onChange={set('product_name')} required /></label>
        <label>Region<input value={form.region} onChange={set('region')} /></label>
        <label>Primary ingredient<input value={form.primary_ingredient} onChange={set('primary_ingredient')} /></label>
        <button type="submit">Add product</button>
      </form>
    </>
  );
}
