import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { User, Mail, Lock, Loader2 } from 'lucide-react';

function InputIcon({ icon: Icon }) {
  return (
    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
      <Icon className="h-4 w-4" style={{ color: '#f97316' }} />
    </div>
  );
}

export default function Register() {
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const { register, isRegistering, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await register(formData);
    if (success) navigate('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative blobs */}
      <div
        className="absolute top-0 left-0 w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #f97316, #fbbf24)' }}
      />
      <div
        className="absolute bottom-0 right-0 w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #ec4899, #a855f7)' }}
      />

      <div className="card w-full max-w-md relative z-10 page-enter">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black gradient-text mb-1">Join Rovo</h1>
          <p style={{ color: '#a16040' }} className="text-sm">Create your account — it's free!</p>
        </div>

        {error && (
          <div className="rounded-2xl p-3 mb-6 text-sm font-medium" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: '#92400e' }}>Username</label>
            <div className="relative">
              <InputIcon icon={User} />
              <input
                type="text"
                className="input-field pl-11"
                placeholder="johndoe"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
              />
            </div>
          </div>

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
            disabled={isRegistering}
            className="btn-primary w-full mt-2"
          >
            {isRegistering ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm" style={{ color: '#a16040' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-bold gradient-text hover:opacity-80 transition-opacity">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
