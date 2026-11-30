import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, getToken, saveSession } from '../api/client.js';
import { ErrorMsg } from '../components.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  if (getToken()) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { token, lab } = await api.post('/auth/login', { email, password });
      saveSession(token, lab);
      navigate('/dashboard');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="card login-box">
      <h1>FermentIKS Login</h1>
      <form onSubmit={submit}>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <ErrorMsg error={error} />
        <button type="submit">Log in</button>
      </form>
    </div>
  );
}
