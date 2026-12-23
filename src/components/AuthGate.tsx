import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function formatGoogleAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/unauthorized-domain')) {
    return 'এই ডোমেইনটি Firebase Authorized Domains-এ যুক্ত করা হয়নি।';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'লগইন পপ-আপটি বন্ধ হয়ে গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
  }
  return 'অ্যাডমিন লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
}

export function AuthGate() {
  const { registerWithPhone, loginWithPhone, signInWithGoogle } = useAuth();

  const [view, setView] = useState<'login' | 'register' | 'admin'>(() => {
    if (typeof window === 'undefined') return 'login';
    const isAdminUrl =
      window.location.pathname === '/admin' ||
      new URLSearchParams(window.location.search).get('admin') === '1' ||
      window.location.hash === '#admin';
    return isAdminUrl ? 'admin' : 'login';
  });

  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get('ref') || '').toUpperCase();
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (referralCode) {
      setView('register');
    }
  }, [referralCode]);

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (view === 'login') {
        await loginWithPhone({ identifier, password });
      } else {
        await registerWithPhone({
          username,
          phone,
          password,
          referralCode: referralCode.trim() || undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন সম্পন্ন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatGoogleAuthError(err));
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
                {view === 'login' && error.includes('পাওয়া যায়নি') && (
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = identifier.trim();
                      if (/^\+?[0-9০-৯\s\-]{8,16}$/.test(trimmed)) {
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

            <form onSubmit={handleMemberSubmit} className="space-y-4">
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
                {loading ? 'Please wait...' : view === 'login' ? 'Login' : 'Sign Up'}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-emerald-950 flex items-center justify-center text-xs text-[#7E9087]">
              <span className="text-[11px] text-[#7E9087]">Game Credits · Entertainment Only</span>
            </div>
          </>
        ) : (
          <div className="space-y-5">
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
              <h2 className="text-lg font-semibold text-[#F5F2EA]">অ্যাডমিন সাইন ইন</h2>
            </div>

            <p className="text-xs text-[#95A79E] leading-relaxed">
              অ্যাডমিন প্যানেল খুলতে আপনার নিবন্ধিত Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            </p>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-700/50 flex items-start gap-2.5 text-xs text-red-200 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleAdminGoogleLogin()}
              className="w-full min-h-[48px] px-4 rounded-xl bg-gold-metallic hover:brightness-110 text-[#070A09] font-bold text-sm flex items-center justify-center gap-3 shadow-lg disabled:opacity-60 transition-all cursor-pointer"
            >
              <GoogleIcon />
              <span>{loading ? 'যাচাই হচ্ছে...' : 'Google দিয়ে অ্যাডমিন লগইন'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
