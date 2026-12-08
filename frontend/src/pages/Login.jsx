import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, auth } from '../api';
import Button from '../components/Button';
import Input from '../components/Input';
import heroImg from '../assets/img/login-hero.png';
import leafBrass from '../assets/icons/leaf-brass.svg';
import cloudIcon from '../assets/icons/cloud.svg';
import displayIcon from '../assets/icons/display-gold.svg';
import restaurantIcon from '../assets/icons/restaurant-gold.svg';
import eyeIcon from '../assets/icons/eye.svg';
import errorIcon from '../assets/icons/error.svg';

const REMEMBER_KEY = 'menucloud_remember_email';

const features = [
  { icon: cloudIcon, label: 'Cloud Storage' },
  { icon: displayIcon, label: 'Live Displays' },
  { icon: restaurantIcon, label: 'Multi Restaurant' },
];

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(localStorage.getItem(REMEMBER_KEY) || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(!!localStorage.getItem(REMEMBER_KEY));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (auth.token) return <Navigate to="/dashboard" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) return setError('Please enter your email and password.');
    setBusy(true);
    try {
      const { token, admin } = await api.login(email.trim(), password);
      auth.save(token, admin);
      if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.status === 401 ? 'Incorrect email or password. Please try again.' : err.message);
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  return (
    <div className="flex min-h-screen flex-col bg-espresso">
      {/* Ivory masthead */}
      <header className="relative flex h-[72px] shrink-0 items-center justify-between bg-ivory px-6 sm:px-[84px]">
        <div className="flex items-center gap-[9px]">
          <img src={leafBrass} alt="" className="h-7 w-7" />
          <span className="font-serif text-[35px] font-semibold leading-[39px] text-forest">MenuCloud</span>
        </div>
        <div className="hidden items-center gap-[14px] sm:flex">
          <span className="h-px w-7 bg-gold" />
          <span className="text-eyebrow font-medium text-forest">ADMIN PORTAL</span>
        </div>
        <div className="absolute bottom-0 left-0 h-px w-full bg-gold" />
      </header>

      <main className="relative flex flex-1 items-center">
        <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div
          className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(90deg, rgba(20,18,16,0.87) 0%, rgba(20,18,16,0.65) 36%, rgba(20,18,16,0.09) 66%, rgba(20,18,16,0.25) 100%)' }}
        />

        <div className="relative z-10 grid w-full grid-cols-1 items-center lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          {/* Editorial hero */}
          <section className="hidden min-h-[828px] flex-col justify-between py-[79px] pl-[84px] lg:flex">
            <div>
              <div className="flex items-center gap-[11px]">
                <span className="h-px w-8 bg-gold" />
                <span className="text-eyebrow font-medium text-gold">DIGITAL MENU MANAGEMENT</span>
              </div>
              <div className="mt-[34px] flex w-[700px] max-w-full flex-col gap-[22px]">
                <h2 className="text-display text-ivory">
                  Every Menu,
                  <br />
                  <em className="text-gold">Always Up to Date.</em>
                </h2>
                <p className="w-[424px] text-body text-linen">
                  Manage menus across your restaurants and publish updates to every display from one workspace.
                </p>
                <div className="h-px w-[450px] bg-gold opacity-[0.52]" />
                <div className="flex gap-6">
                  {features.map((f) => (
                    <div key={f.label} className="flex items-center gap-[7px]">
                      <img src={f.icon} alt="" className="h-5 w-5" />
                      <span className="text-small text-ivory">{f.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gold opacity-[0.68]" />
              <span className="font-script text-[34px] leading-[41px] text-gold">Good food, great screens</span>
            </div>
          </section>

          {/* Sign-in card */}
          <section className="flex justify-center px-4 py-10 lg:justify-end lg:py-0 lg:pr-[25px]">
            <form
              onSubmit={onSubmit}
              noValidate
              className="flex w-full max-w-[470px] flex-col gap-6 rounded-card border border-hairline bg-ivory px-[39px] py-[35px] shadow-card"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-[7px]">
                  <img src={leafBrass} alt="" className="h-6 w-6" />
                  <span className="font-serif text-h3 font-semibold text-forest">MenuCloud</span>
                </div>
                <div className="h-px bg-gold opacity-60" />
                <h2 className="text-h2">Admin Login</h2>
                <p className="text-body text-charcoal">Sign in to manage your restaurants and menus.</p>
              </div>

              <div className="flex flex-col gap-4">
                <Input
                  id="email"
                  label="EMAIL ADDRESS"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@restaurant.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  id="password"
                  label="PASSWORD"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  right={
                    <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      <img src={eyeIcon} alt="" className="h-[18px] w-[18px]" />
                    </button>
                  }
                />
                <label className="flex h-[22px] cursor-pointer items-center gap-2 text-small text-charcoal">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded-[4px] border border-taupe accent-forest"
                  />
                  Remember me
                </label>
                <Button type="submit" large arrow disabled={busy} className="w-full">
                  {busy ? 'Signing in…' : 'Sign In'}
                </Button>
              </div>

              {error && (
                <div role="alert" className="flex min-h-[40px] items-center gap-2 rounded-card bg-wine/[0.08] px-[11px] py-2">
                  <img src={errorIcon} alt="" className="h-[17px] w-[17px]" />
                  <p className="text-small text-wine">{error}</p>
                </div>
              )}
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
