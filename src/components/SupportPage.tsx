import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Headset,
  MessageSquare,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface SupportTicket {
  id: string;
  topic: string;
  message: string;
  createdAt: string;
}

const FAQ_ITEMS = [
  {
    q: 'উত্তোলন (Withdraw) করার নিয়ম কী?',
    a: 'উত্তোলন পেজে গিয়ে "+" বাটনে ক্লিক করে আপনার Bkash, Nagad বা Rocket নাম্বার যুক্ত করুন। সর্বনিম্ন উত্তোলন ৩০০ টাকা।',
  },
  {
    q: 'জমা (Deposit) ও বোনাস কীভাবে পাবো?',
    a: 'প্রমোশন/ডিপোজিট পেজে গিয়ে পছন্দের প্যাকেজ নির্বাচন করে অনুরোধ জমা দিতে পারেন অথবা ইনস্ট্যান্ট বোনাস ক্লেইম করতে পারেন।',
  },
  {
    q: 'অ্যাকাউন্ট বা পাসওয়ার্ড সমস্যা হলে কী করবো?',
    a: 'নিচের সাপোর্ট ফর্মের মাধ্যমে আপনার ইউজারনেম ও UID উল্লেখ করে মেসেজ পাঠালে অ্যাডমিন প্যানেল থেকে সহায়তা দেওয়া হবে।',
  },
];

export function SupportPage() {
  const { user, setActivePage } = useAuth();
  const [topic, setTopic] = useState('জমা ও উত্তোলন সহায়তা');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [sentBanner, setSentBanner] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedTg, setCopiedTg] = useState(false);

  const handleCopyTelegram = async () => {
    try {
      await navigator.clipboard.writeText('@bdking99X');
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedTg(true);
    window.setTimeout(() => setCopiedTg(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    const ticket: SupportTicket = {
      id: `SUP-${Math.floor(10000 + Math.random() * 90000)}`,
      topic,
      message: trimmed,
      createdAt: new Date().toLocaleString(),
    };
    setTickets((prev) => [ticket, ...prev]);
    setMessage('');
    setSentBanner(`আপনার সাপোর্ট টিকিট (${ticket.id}) সফলভাবে পাঠানো হয়েছে!`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B1B17] via-[#0E2E26] to-[#0B1B17] border border-[#D4AF37]/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#1AD473] to-[#0DA855] flex items-center justify-center shadow-[0_0_18px_rgba(22,201,110,0.4)] shrink-0">
            <Headset className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-xs text-[#D4AF37] font-medium">২৪/৭ লাইভ হেল্প ডেস্ক · BDKING99</p>
            <h1 className="font-sans text-xl md:text-2xl font-bold text-[#F5F2EA]">
              কাস্টমার সাপোর্ট সেন্টার
            </h1>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-700/50 text-xs font-semibold text-emerald-300">
          <Clock className="w-3.5 h-3.5" /> ২৪ ঘন্টা সচল
        </span>
      </div>

      {/* Telegram Direct Support Card */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B1E2E] via-[#102E46] to-[#0B1E2E] border border-[#229ED9]/45 p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#229ED9] flex items-center justify-center shadow-[0_0_16px_rgba(34,158,217,0.4)] shrink-0">
            <Send className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[11px] text-[#7DD3FC] font-medium">টেলিগ্রাম সাপোর্ট (দ্রুত সহায়তা)</p>
            <p className="font-mono-tabular text-base font-bold text-white tracking-wide">
              @bdking99X
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyTelegram()}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#081622] border border-[#229ED9]/40 text-xs font-semibold text-[#BAE6FD] hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {copiedTg ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>কপি</span>
              </>
            )}
          </button>

          <a
            href="https://t.me/bdking99X"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 rounded-xl bg-[#229ED9] hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Telegram-এ যান</span>
          </a>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setActivePage('withdraw')}
          className="p-3.5 rounded-xl bg-[#0D1411] border border-emerald-900/50 hover:border-[#D4AF37]/50 text-left space-y-1 cursor-pointer transition-colors"
        >
          <Wallet className="w-5 h-5 text-[#D4AF37]" />
          <p className="text-xs font-bold text-[#F5F2EA]">উত্তোলন (Bkash/Nagad)</p>
          <p className="text-[11px] text-[#8FA097]">নাম্বার এড ও ৩০০৳+ উত্তোলন</p>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('deposit')}
          className="p-3.5 rounded-xl bg-[#0D1411] border border-emerald-900/50 hover:border-[#D4AF37]/50 text-left space-y-1 cursor-pointer transition-colors"
        >
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <p className="text-xs font-bold text-[#F5F2EA]">প্রমোশন ও জমা</p>
          <p className="text-[11px] text-[#8FA097]">কয়েন প্যাক ও বোনাস</p>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('profile')}
          className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-[#0D1411] border border-emerald-900/50 hover:border-[#D4AF37]/50 text-left space-y-1 cursor-pointer transition-colors"
        >
          <MessageSquare className="w-5 h-5 text-[#F6DC8C]" />
          <p className="text-xs font-bold text-[#F5F2EA]">সদস্য অ্যাকাউন্ট</p>
          <p className="text-[11px] text-[#8FA097]">আইডি ও লেনদেন ইতিহাস</p>
        </button>
      </div>

      {/* Support Message Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#0D1411] border border-emerald-900/50 p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-bold text-[#F5F2EA]">
            সাপোর্টে মেসেজ পাঠান
          </h2>
          {user && (
            <span className="font-mono-tabular text-xs text-[#D4AF37]">
              {user.username} ({user.uid})
            </span>
          )}
        </div>

        {sentBanner && (
          <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-600/50 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{sentBanner}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#95A79E] mb-1.5">
            সমস্যার বিষয় নির্বাচন করুন
          </label>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#080D0B] border border-emerald-900/60 text-xs sm:text-sm text-[#F5F2EA] focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="জমা ও উত্তোলন সহায়তা">জমা ও উত্তোলন সহায়তা</option>
            <option value="Bkash / Nagad / Rocket নাম্বার সমস্যা">
              Bkash / Nagad / Rocket নাম্বার সমস্যা
            </option>
            <option value="অ্যাকাউন্ট ও পাসওয়ার্ড সহায়তা">অ্যাকাউন্ট ও পাসওয়ার্ড সহায়তা</option>
            <option value="গেম বা বোনাস সংক্রান্ত প্রশ্ন">গেম বা বোনাস সংক্রান্ত প্রশ্ন</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#95A79E] mb-1.5">
            বিস্তারিত লিখুন
          </label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="আপনার সমস্যার বিস্তারিত লিখুন..."
            className="w-full p-3.5 rounded-xl bg-[#080D0B] border border-emerald-900/60 text-xs sm:text-sm text-[#F5F2EA] placeholder:text-[#5F7068] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#16C96E] to-[#0DA855] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" />
          সাপোর্ট মেসেজ পাঠান
        </button>

        {tickets.length > 0 && (
          <div className="pt-2 border-t border-emerald-950 space-y-2">
            <p className="text-xs font-semibold text-[#F6DC8C]">আপনার পাঠানো টিকিট</p>
            {tickets.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl bg-[#080D0B] border border-emerald-900/40 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular font-bold text-emerald-400">{t.id}</span>
                  <span className="text-[11px] text-[#7E9087]">{t.createdAt}</span>
                </div>
                <p className="font-semibold text-[#F5F2EA]">{t.topic}</p>
                <p className="text-[#B9C4BE]">{t.message}</p>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* FAQ Accordion */}
      <div className="rounded-2xl bg-[#0D1411] border border-emerald-900/50 p-5 space-y-3">
        <h2 className="font-sans text-base font-bold text-[#F5F2EA]">সাধারণ প্রশ্ন ও উত্তর</h2>
        <div className="divide-y divide-emerald-950">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[#F6DC8C] cursor-pointer"
                >
                  <span>{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs text-[#B9C4BE] leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
