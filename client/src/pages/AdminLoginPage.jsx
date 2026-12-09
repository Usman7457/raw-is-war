import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Shield, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';

export default function AdminLoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const from = location.state?.from?.pathname || '/admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Both email/username and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <SeoMeta title="Archivist Login" description="Secure JWT authentication for RAW IS WAR administrators." noIndex />

      <div className="w-full rounded-3xl border border-zinc-800 bg-arena-charcoal/95 p-8 shadow-arena">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-700/60 bg-red-950/60 text-red-500">
          <Shield className="h-7 w-7" />
        </div>

        <h1 className="mt-4 text-center font-arena text-4xl tracking-wider text-white">
          ARCHIVIST PORTAL
        </h1>
        <p className="mt-1 text-center text-xs text-zinc-400">
          Authorized RAW IS WAR database administrators only
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-700 bg-red-950/60 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
              Email or Username
            </label>
            <div className="relative">
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rawiswar.com"
                autoComplete="username"
                className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2.5 pl-10 pr-3 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
              />
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-300">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete="current-password"
                className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2.5 pl-10 pr-3 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
              />
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-crimson transition hover:bg-red-500 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Enter Control Room'}
          </button>
        </form>
      </div>
    </div>
  );
}
