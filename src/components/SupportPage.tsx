import { CheckCircle2, Clock, Copy, Headset, Send } from 'lucide-react';
import { useState } from 'react';

const TELEGRAM_SUPPORT_HANDLE = '@bdking99X';
const TELEGRAM_SUPPORT_URL = 'https://t.me/bdking99X';

export function SupportPage() {
  const [copiedTg, setCopiedTg] = useState(false);

  const handleCopyTelegram = async () => {
    try {
      await navigator.clipboard.writeText(TELEGRAM_SUPPORT_HANDLE);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedTg(true);
    window.setTimeout(() => setCopiedTg(false), 2000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 min-h-[60vh] flex flex-col justify-start pt-2">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B1B17] via-[#0E2E26] to-[#0B1B17] border border-[#D4AF37]/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#1AD473] to-[#0DA855] flex items-center justify-center shadow-[0_0_18px_rgba(22,201,110,0.4)] shrink-0">
            <Headset className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-xs text-[#D4AF37] font-medium">২৪/৭ লাইভ হেল্প ডেস্ক · BDKING99</p>
            <h1 className="font-sans text-xl font-bold text-[#F5F2EA]">কাস্টমার সাপোর্ট</h1>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-700/50 text-xs font-semibold text-emerald-300">
          <Clock className="w-3.5 h-3.5" /> ২৪ ঘণ্টা সচল
        </span>
      </div>

      {/* Telegram Support ID Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0B1E2E] via-[#102E46] to-[#0B1E2E] border border-[#229ED9]/50 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#229ED9] flex items-center justify-center shadow-[0_0_18px_rgba(34,158,217,0.45)] shrink-0">
            <Send className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#7DD3FC] font-medium">টেলিগ্রাম সাপোর্ট আইডি</p>
            <p className="font-mono-tabular text-lg font-bold text-white tracking-wide truncate">
              {TELEGRAM_SUPPORT_HANDLE}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyTelegram()}
            className="min-h-[44px] px-4 rounded-xl bg-[#081622] border border-[#229ED9]/45 text-xs font-semibold text-[#BAE6FD] hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            {copiedTg ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>আইডি কপি করুন</span>
              </>
            )}
          </button>

          <a
            href={TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] px-5 rounded-xl bg-[#229ED9] hover:brightness-110 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all"
          >
            <Send className="w-4 h-4" />
            <span>Telegram-এ যোগাযোগ করুন</span>
          </a>
        </div>
      </div>
    </div>
  );
}
