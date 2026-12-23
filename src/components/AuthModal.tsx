import { AlertCircle, CheckCircle2, Shield, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    applySession,
    setActivePage,
  } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get('ref') || '').toUpperCase();
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (authModalMode === 'login') {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0D1411] border border-[#D4AF37]/30 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs text-[#D4AF37] font-medium mb-1">
              Entertainment Account · Virtual Coins
            </p>
            <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#F5F2EA]">
              {authModalMode === 'login' ? 'Sign In to BDKING99' : 'Create Account'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={closeAuthModal}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#95A79E] hover:text-white hover:bg-[#14221C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080D0B] border border-emerald-950 mb-5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal('login');
            }}
            className={`min-h-[40px] rounded-md text-sm font-medium transition-colors cursor-pointer ${
              authModalMode === 'login'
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
              openAuthModal('register');
            }}
            className={`min-h-[40px] rounded-md text-sm font-medium transition-colors cursor-pointer ${
              authModalMode === 'register'
                ? 'bg-[#0E4D39] text-[#F6DC8C]'
                : 'text-[#95A79E] hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 flex items-start gap-2.5 text-sm text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {authModalMode === 'login' ? (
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
                  Username (3–24 characters)
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="RoyalPlayer99"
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
            <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {authModalMode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#B9C4BE] mb-1.5">
                Referral Code (Optional · +500 Bonus Coins)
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
            className="w-full min-h-[44px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            {loading
              ? 'Verifying...'
              : authModalMode === 'login'
                ? 'Sign In'
                : 'Register & Claim 5,000 Virtual Coins'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-emerald-950 flex items-center justify-between gap-3 text-xs text-[#8FA097]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[11px]">Game Credits · Entertainment Only</span>
          </span>
          <button
            type="button"
            onClick={() => {
              closeAuthModal();
              setActivePage('admin');
            }}
            className="flex items-center gap-1 text-[#D4AF37] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Portal</span>
          </button>
        </div>
      </div>
    </div>
  );
}
