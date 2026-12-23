import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import React, { useState } from 'react';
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
    return 'এই ডোমেইনটি Firebase Authorized Domains-এ যুক্ত করা হয়নি। Firebase Console → Authentication → Settings → Authorized domains-এ আপনার ডোমেইনটি যোগ করুন।';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'লগইন পপ-আপটি বন্ধ হয়ে গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'ইন্টারনেট সংযোগে সমস্যা হচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  return 'লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
}

export function AuthGate() {
  const { signInWithGoogle } = useAuth();

  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname === '/admin' ||
      new URLSearchParams(window.location.search).get('admin') === '1' ||
      window.location.hash === '#admin'
    );
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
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

        {!isAdminView ? (
          <div className="space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="font-sans text-lg font-bold text-[#F5F2EA]">
                স্বাগতম! আপনার অ্যাকাউন্টে প্রবেশ করুন
              </h2>
              <p className="text-xs text-[#95A79E] leading-relaxed">
                Google দিয়ে এক ক্লিকেই লগইন বা নতুন অ্যাকাউন্ট খুলুন। আপনার ব্যালেন্স ও তথ্য সব মোবাইলেই নিরাপদে থাকবে।
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-700/50 flex items-start gap-2.5 text-xs text-red-200 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleLogin()}
              className="w-full min-h-[48px] px-4 rounded-xl bg-white hover:bg-gray-100 text-[#1F2937] font-semibold text-sm flex items-center justify-center gap-3 shadow-lg disabled:opacity-60 transition-all cursor-pointer"
            >
              <GoogleIcon />
              <span>{loading ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন / সাইন আপ করুন'}</span>
            </button>

            <div className="pt-4 border-t border-emerald-950 flex items-center justify-center">
              <span className="text-[11px] text-[#7E9087]">Game Credits · Entertainment Only</span>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsAdminView(false);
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
              onClick={() => void handleGoogleLogin()}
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
