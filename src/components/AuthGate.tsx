import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function AuthGate() {
  const { applySession } = useAuth();

  const [view, setView] = useState<'login' | 'register' | 'admin'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get('ref') || '').toUpperCase();
  });

  // Admin portal state
  const [adminStatus, setAdminStatus] = useState<{
    loading: boolean;
    envConfigured: boolean;
    claimed: boolean;
  }>({ loading: true, envConfigured: false, claimed: true });
  const [adminIdentifier, setAdminIdentifier] = useState('admin@bdking99.demo');
  const [adminUsername, setAdminUsername] = useState('BDKING_Admin');
  const [adminEmail, setAdminEmail] = useState('admin@bdking99.demo');
  const [adminPassword, setAdminPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (referralCode) {
      setView('register');
    }
  }, [referralCode]);

  useEffect(() => {
    if (view !== 'admin') return;
    let cancelled = false;
    setAdminStatus((s) => ({ ...s, loading: true }));
    api
      .getAdminStatus()
      .then((res) => {
        if (!cancelled) {
          setAdminStatus({
            loading: false,
            envConfigured: res.envConfigured,
            claimed: res.claimed,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdminStatus({ loading: false, envConfigured: false, claimed: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [view]);

  const handlePlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (view === 'login') {
        const res = await api.login({ identifier, password });
        await applySession(res.token, res.user, res.wallet);
      } else {
        const res = await api.register({
          username,
          phone,
          password,
          referralCode: referralCode.trim() || undefined,
        });
        await applySession(res.token, res.user, res.wallet);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const isFirstRunClaim = !adminStatus.envConfigured && !adminStatus.claimed;
      if (isFirstRunClaim) {
        const res = await api.claimAdmin({
          username: adminUsername,
          email: adminEmail,
          password: adminPassword,
        });
        await applySession(res.token, res.user, res.wallet);
      } else {
        const res = await api.adminLogin({
          identifier: adminIdentifier,
          password: adminPassword,
        });
        await applySession(res.token, res.user, res.wallet);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A09] text-[#F5F2EA] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle atmospheric emerald & gold background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(14,77,57,0.28),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(212,175,55,0.08),_transparent_50%)]"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#0D1411] border border-[#D4AF37]/35 p-6 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-gold-metallic">
            BDKING99
          </h1>
          <p className="text-xs text-[#95A79E] mt-1.5">
            Entertainment Games · Play with Virtual Coins
          </p>
        </div>

        {view !== 'admin' ? (
          <>
            {/* Login / Sign Up Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070A09] border border-emerald-950 mb-6">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('login');
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  view === 'login'
                    ? 'bg-[#0E4D39] text-[#F6DC8C]'
                    : 'text-[#95A79E] hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('register');
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  view === 'register'
                    ? 'bg-[#0E4D39] text-[#F6DC8C]'
                    : 'text-[#95A79E] hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-xs text-red-200 space-y-2">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {view === 'login' && error.includes('পাওয়া যায়নি') && (
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = identifier.trim();
                      if (/^\+?[0-9\s\-]{8,16}$/.test(trimmed)) {
                        setPhone(trimmed);
                      } else if (trimmed.length >= 3) {
                        setUsername(trimmed);
                      }
                      setError(null);
                      setView('register');
                    }}
                    className="w-full py-2 rounded-md bg-[#0E4D39] text-[#F6DC8C] font-semibold hover:brightness-110 transition-all cursor-pointer"
                  >
                    এই তথ্য দিয়ে নতুন Sign Up করুন →
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handlePlayerSubmit} className="space-y-4">
              {view === 'login' ? (
                <div>
                  <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
                    Phone Number or Username
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="017XXXXXXXX or username"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm font-mono-tabular text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-[#95A79E] hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {view === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
                    Referral Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="KINGXXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm font-mono-tabular text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : view === 'login'
                    ? 'Login'
                    : 'Sign Up'}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-emerald-950 flex items-center justify-between text-xs text-[#7E9087]">
              <span className="text-[11px] text-[#7E9087]">Game Credits · Entertainment Only</span>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('admin');
                }}
                className="inline-flex items-center gap-1 text-[#D4AF37] hover:underline cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            </div>
          </>
        ) : (
          /* Admin Login / First-Run Claim inside Gate */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setView('login');
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#95A79E] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </button>

            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-lg font-semibold text-[#F5F2EA]">
                {!adminStatus.envConfigured && !adminStatus.claimed
                  ? 'Claim Admin Access'
                  : 'Admin Sign In'}
              </h2>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-950/60 border border-red-700/50 flex items-start gap-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {adminStatus.loading ? (
              <p className="text-xs text-[#8FA097] py-4 text-center">Checking admin status...</p>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                {!adminStatus.envConfigured && !adminStatus.claimed ? (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                        Admin Username
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                        Admin Email
                      </label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
                      />
                    </div>
                  </>
                ) : (
                  !adminStatus.envConfigured && (
                    <div>
                      <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                        Admin Email or Username
                      </label>
                      <input
                        type="text"
                        required
                        value={adminIdentifier}
                        onChange={(e) => setAdminIdentifier(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
                      />
                    </div>
                  )
                )}

                <div>
                  <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                    {adminStatus.envConfigured ? 'Admin Passcode' : 'Admin Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {loading
                    ? 'Verifying...'
                    : !adminStatus.envConfigured && !adminStatus.claimed
                      ? 'Claim Admin Access'
                      : 'Sign In as Admin'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
