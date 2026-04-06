import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Lock, Mail, Loader2 } from 'lucide-react';

function InputIcon({ icon: Icon }) {
  return (
    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
      <Icon className="h-4 w-4" style={{ color: '#f97316' }} />
    </div>
  );
}

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const { login, isLoggingIn, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(formData);
    if (success) navigate('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative blobs */}
      <div
        className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #f97316, #ec4899)' }}
      />
      <div
        className="absolute bottom-0 left-0 w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a855f7, #ec4899)' }}
      />

      <div className="card w-full max-w-md relative z-10 page-enter">
        {/* Logo / Hero */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black gradient-text mb-1">Rovo</h1>
          <p className="text-sm font-semibold mb-4" style={{ color: '#c4a882' }}>Welcome back!</p>
          <p style={{ color: '#a16040' }} className="text-sm">Sign in to continue</p>
        </div>

        {error && (
          <div className="rounded-2xl p-3 mb-6 text-sm font-medium" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: '#92400e' }}>Email Address</label>
            <div className="relative">
              <InputIcon icon={Mail} />
              <input
                type="email"
                className="input-field pl-11"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: '#92400e' }}>Password</label>
            <div className="relative">
              <InputIcon icon={Lock} />
              <input
                type="password"
                className="input-field pl-11"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="btn-primary w-full mt-2"
          >
            {isLoggingIn ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm" style={{ color: '#a16040' }}>
          Don't have an account?{' '}
          <Link to="/register" className="font-bold gradient-text hover:opacity-80 transition-opacity">
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}
