import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { getGoogleClientId } from '../services/api';
import { loginUser, googleLoginUser } from '../services/queueService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import ErrorBanner from '../components/ErrorBanner';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const showGoogleLogin = Boolean(getGoogleClientId());

  function redirectAfterAuth(role) {
    const returnTo = location.state?.from;
    if (returnTo && typeof returnTo === 'string' && returnTo.startsWith('/')) {
      navigate(returnTo, { replace: true });
      return;
    }
    if (role === 'ADMIN') navigate('/admin/dashboard');
    else if (role === 'STAFF') navigate('/staff/dashboard');
    else navigate('/organisations');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await loginUser(email, password);
      login(data.user, data.access_token);
      redirectAfterAuth(data.user.role);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    setError('');
    try {
      const data = await googleLoginUser(credentialResponse.credential);
      login(data.user, data.access_token);
      redirectAfterAuth(data.user.role);
    } catch (err) {
      setError(
        err.userMessage || err.response?.data?.detail || 'Google sign-in failed. Please try again.'
      );
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 bg-brand-mint/40">
      <Card className="w-full max-w-md">
        <div className="flex justify-center mb-4">
          <img
            src="/logo.png"
            alt="QueueLess"
            className="h-20 w-auto object-contain"
          />
        </div>
        <h1 className="text-2xl font-bold text-brand-green mb-1 text-center">Welcome Back</h1>
        <p className="text-sm text-gray-600 mb-5 text-center">Sign in to manage or join a queue.</p>

        <ErrorBanner message={error} />

        <form onSubmit={handleSubmit} className="space-y-4 mt-3">
          <Input
            id="email"
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <Input
            id="password"
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        {showGoogleLogin && (
          <>
            <div className="my-4 flex items-center gap-2 text-xs text-gray-400">
              <hr className="flex-1" />
              <span>OR</span>
              <hr className="flex-1" />
            </div>

            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google sign-in failed.')}
              />
            </div>
          </>
        )}

        <p className="text-sm text-center text-gray-600 mt-4">
          No account yet?{' '}
          <Link to="/register" className="inline-flex items-center min-h-10 text-brand-green font-semibold hover:underline">
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}
