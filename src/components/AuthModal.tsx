import { AlertCircle, CheckCircle2, X } from 'lucide-react';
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

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/unauthorized-domain')) {
        setError('এই ডোমেইনটি Firebase Authorized Domains-এ যুক্ত করা হয়নি।');
      } else if (raw.includes('auth/popup-closed-by-user')) {
        setError('লগইন পপ-আপটি বন্ধ হয়ে গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else {
        setError('লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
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

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 flex items-start gap-2.5 text-sm text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <p className="text-xs text-[#95A79E] leading-relaxed mb-5">
          Google দিয়ে লগইন করুন — আপনার ভার্চুয়াল ব্যালেন্স এবং সব ইতিহাস স্থায়ীভাবে ক্লাউডে সংরক্ষিত থাকবে।
        </p>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleSignIn()}
          className="w-full min-h-[48px] px-4 rounded-xl bg-white hover:bg-gray-100 text-[#1F2937] font-semibold text-sm flex items-center justify-center gap-3 shadow-lg disabled:opacity-60 transition-all cursor-pointer"
        >
          <GoogleIcon />
          <span>{loading ? 'লগইন হচ্ছে...' : 'Google দিয়ে চালিয়ে যান'}</span>
        </button>

        <div className="mt-5 pt-4 border-t border-emerald-950 flex items-center justify-center gap-3 text-xs text-[#8FA097]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[11px]">Game Credits · Entertainment Only</span>
          </span>
        </div>
      </div>
    </div>
  );
}
