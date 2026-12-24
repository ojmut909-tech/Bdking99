import { AlertCircle, CheckCircle2, Copy, Gift, Send } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  api,
  getTelegramBonusTxId,
  TELEGRAM_BONUS_AMOUNT,
  TELEGRAM_CHANNEL_URL,
} from '../lib/api';

interface TelegramBonusCardProps {
  variant?: 'dark' | 'light';
}

export function TelegramBonusCard({ variant = 'dark' }: TelegramBonusCardProps) {
  const { user, transactions, updateWallet, prependTransaction, openAuthModal } = useAuth();
  const [joinedClicked, setJoinedClicked] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const alreadyClaimed = Boolean(
    user &&
      transactions.some(
        (t) => t.id === getTelegramBonusTxId(user.id) || t.channel === 'Telegram Channel Bonus'
      )
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(TELEGRAM_CHANNEL_URL);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleClaim = async () => {
    setFeedback(null);
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!joinedClicked) {
      setFeedback({
        type: 'err',
        text: 'বোনাস নেওয়ার আগে প্রথমে “১. চ্যানেলে জয়েন করুন” বাটনে চাপ দিয়ে টেলিগ্রাম চ্যানেলে জয়েন করুন।',
      });
      return;
    }
    setClaiming(true);
    try {
      const res = await api.claimTelegramBonus('');
      updateWallet(res.wallet);
      prependTransaction(res.transaction);
      setFeedback({
        type: 'ok',
        text: `অভিনন্দন! টেলিগ্রাম চ্যানেল জয়েন বোনাস ৳ ${TELEGRAM_BONUS_AMOUNT} আপনার ব্যালেন্সে যোগ হয়েছে!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'বোনাস সংগ্রহ করা যায়নি।',
      });
    } finally {
      setClaiming(false);
    }
  };

  const isLight = variant === 'light';

  return (
    <div
      className={
        isLight
          ? 'rounded-2xl bg-[#EEF8FF] border border-[#229ED9]/40 p-4 space-y-3 text-[#1E293B]'
          : 'rounded-2xl bg-gradient-to-br from-[#0A1F2E] via-[#0E2D42] to-[#0B1B27] border border-[#D4AF37]/45 p-4 md:p-5 space-y-3.5 text-[#F5F2EA] shadow-xl'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#29B6F6] to-[#0288D1] flex items-center justify-center shadow-[0_0_16px_rgba(34,158,217,0.4)] shrink-0">
            <Gift className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p
              className={`text-[11px] font-semibold ${
                isLight ? 'text-[#0369A1]' : 'text-[#7DD3FC]'
              }`}
            >
              টেলিগ্রাম চ্যানেল জয়েন বোনাস · একবারের জন্য
            </p>
            <h3 className={`text-sm sm:text-base font-bold ${isLight ? 'text-[#0F172A]' : 'text-white'}`}>
              চ্যানেলে জয়েন করলেই ৳ {TELEGRAM_BONUS_AMOUNT} বোনাস!
            </h3>
            <p
              className={`text-[11px] font-mono-tabular truncate ${
                isLight ? 'text-[#475569]' : 'text-[#BAE6FD]'
              }`}
            >
              @bdking99channel
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
            alreadyClaimed
              ? 'bg-emerald-600/20 border border-emerald-500/50 text-emerald-400'
              : 'bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#F6DC8C]'
          } ${isLight && !alreadyClaimed ? '!text-[#8B6914] !bg-[#FBF3DC]' : ''} ${
            isLight && alreadyClaimed ? '!text-emerald-700 !bg-emerald-50' : ''
          }`}
        >
          {alreadyClaimed ? 'বোনাস নেওয়া হয়েছে ✓' : `+৳ ${TELEGRAM_BONUS_AMOUNT}`}
        </span>
      </div>

      {/* Action Buttons: Join Channel + Copy Link */}
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            setJoinedClicked(true);
            setFeedback(null);
          }}
          className="flex-1 min-w-[160px] min-h-[42px] px-4 rounded-xl bg-[#229ED9] hover:brightness-110 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all"
        >
          <Send className="w-3.5 h-3.5" />
          <span>১. চ্যানেলে জয়েন করুন</span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            isLight
              ? 'bg-white border border-[#BAE6FD] text-[#0369A1] hover:bg-[#F0F9FF]'
              : 'bg-[#081622] border border-[#229ED9]/40 text-[#BAE6FD] hover:text-white'
          }`}
        >
          {copied ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>কপি হয়েছে</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>লিংক কপি</span>
            </>
          )}
        </button>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 overflow-hidden ${
            feedback.type === 'ok'
              ? isLight
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-emerald-950/70 border-emerald-600/50 text-emerald-200'
              : isLight
                ? 'bg-red-50 border-red-300 text-red-700'
                : 'bg-red-950/70 border-red-700/50 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          )}
          <span className="min-w-0 break-words leading-relaxed">{feedback.text}</span>
        </div>
      )}

      {!alreadyClaimed && (
        <div className="space-y-2 pt-0.5">
          <button
            type="button"
            disabled={claiming}
            onClick={() => void handleClaim()}
            className="w-full min-h-[44px] px-4 rounded-xl bg-gold-metallic hover:brightness-110 text-[#070A09] text-xs sm:text-sm font-bold disabled:opacity-60 transition-all cursor-pointer"
          >
            {claiming
              ? 'বোনাস যোগ হচ্ছে...'
              : `২. ৳ ${TELEGRAM_BONUS_AMOUNT} বোনাস নিন`}
          </button>
          {!joinedClicked && (
            <p className={`text-[11px] text-center ${isLight ? 'text-[#475569]' : 'text-[#93B4C9]'}`}>
              প্রথমে উপরের <strong>“১. চ্যানেলে জয়েন করুন”</strong> বাটনে চাপ দিন, তারপর বোনাস সংগ্রহ করুন।
            </p>
          )}
        </div>
      )}
    </div>
  );
}
