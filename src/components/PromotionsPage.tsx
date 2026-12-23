import {
  CheckCircle2,
  Clock,
  Gift,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { TelegramBonusCard } from './TelegramBonusCard';

export function PromotionsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-5 min-h-[65vh] pb-6">
      {/* Page Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B1B17] via-[#0E2E26] to-[#0B1B17] border border-[#D4AF37]/30 p-5 flex items-center gap-3.5 shadow-lg">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#F4DF9B] to-[#C89C32] flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(212,175,55,0.3)]">
          <Gift className="w-6 h-6 text-[#070A09]" />
        </div>
        <div>
          <p className="text-xs text-[#D4AF37] font-medium">BDKING99 অফার ও পুরস্কার</p>
          <h1 className="font-sans text-xl md:text-2xl font-bold text-[#F5F2EA]">প্রমোশন ও বোনাস</h1>
        </div>
      </div>

      {/* Referral Commission Offer Card (Rules Only) */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B2219] via-[#103628] to-[#081912] border border-[#D4AF37]/50 p-4 sm:p-5 space-y-4 text-[#F5F2EA] shadow-xl">
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#F6DC8C] to-[#C89C32] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(212,175,55,0.35)]">
              <Users className="w-6 h-6 text-[#070A09]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#F6DC8C]">
                রেফার কমিশন অফার · আনলিমিটেড ইনকাম
              </p>
              <h2 className="font-sans text-base sm:text-lg font-bold text-white leading-snug">
                প্রতি সফল রেফারে পাবেন ৳ ৩০৮ টাকা!
              </h2>
              <p className="text-[11px] text-[#B8D8C9]">
                বন্ধুকে রেফার করুন, শর্ত পূরণ হলেই বোনাস নিশ্চিত।
              </p>
            </div>
          </div>

          <span className="px-3.5 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/65 text-[#F6DC8C] text-sm font-extrabold tabular-nums shrink-0">
            +৳ ৩০৮
          </span>
        </div>

        {/* Highlight Stats Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-xl bg-[#071610]/80 border border-[#D4AF37]/25 p-2.5 sm:p-3 text-center">
            <Wallet className="w-4 h-4 text-[#F6DC8C] mx-auto mb-1" />
            <p className="text-[10px] sm:text-[11px] text-[#9CC5B3]">ডিপোজিট শর্ত</p>
            <p className="text-sm sm:text-base font-extrabold text-white tabular-nums mt-0.5">
              ৳ ৩০০
            </p>
          </div>

          <div className="rounded-xl bg-[#071610]/80 border border-[#D4AF37]/25 p-2.5 sm:p-3 text-center">
            <TrendingUp className="w-4 h-4 text-[#F6DC8C] mx-auto mb-1" />
            <p className="text-[10px] sm:text-[11px] text-[#9CC5B3]">টার্নওভার (বাজি)</p>
            <p className="text-sm sm:text-base font-extrabold text-white tabular-nums mt-0.5">
              ৳ ২,০০০
            </p>
          </div>

          <div className="rounded-xl bg-[#071610]/80 border border-emerald-400/35 p-2.5 sm:p-3 text-center">
            <Clock className="w-4 h-4 text-emerald-300 mx-auto mb-1" />
            <p className="text-[10px] sm:text-[11px] text-[#9CC5B3]">কমিশন সময়</p>
            <p className="text-sm sm:text-base font-extrabold text-emerald-300 tabular-nums mt-0.5">
              ২৪ ঘণ্টা
            </p>
          </div>
        </div>

        {/* 3-Step Visual Guide */}
        <div className="rounded-xl bg-[#06130E]/75 border border-white/10 p-3.5 sm:p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#F6DC8C] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>কিভাবে ৳ ৩০৮ টাকা রেফার বোনাস পাবেন?</span>
          </p>

          <div className="space-y-2 text-xs text-[#DCECE4] leading-relaxed">
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#070A09] font-extrabold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                ১
              </span>
              <p>
                আপনার রেফার লিংক বা কোড দিয়ে <strong>একজন নতুন মেম্বার</strong> যুক্ত করুন।
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#070A09] font-extrabold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                ২
              </span>
              <p>
                রেফার করা মেম্বার <strong>৳ ৩০০ টাকা ডিপোজিট</strong> এবং{' '}
                <strong>৳ ২,০০০ টাকা টার্নওভার (বাজি)</strong> সম্পূর্ণ করবে।
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-[#070A09] font-extrabold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                ৩
              </span>
              <p>
                শর্ত পূরণের <strong>২৪ ঘণ্টার মধ্যে</strong> আপনার অ্যাকাউন্টে{' '}
                <strong className="text-[#F6DC8C]">৳ ৩০৮ টাকা</strong> যোগ হয়ে যাবে।
              </p>
            </div>
          </div>
        </div>

        {/* Short Rules Notice */}
        <ul className="space-y-1.5 text-[11.5px] text-[#B8D8C9] px-0.5">
          <li className="flex items-start gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span>যতজন বন্ধুকে রেফার করবেন, প্রত্যেকের জন্য আলাদা করে ৳ ৩০৮ টাকা পাবেন।</span>
          </li>
          <li className="flex items-start gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span>ভুল বা একই ডিভাইসে একাধিক ফেক অ্যাকাউন্ট খুললে কমিশন বাতিল হতে পারে।</span>
          </li>
        </ul>
      </section>

      {/* Telegram Channel Join Bonus Card */}
      <TelegramBonusCard variant="dark" />
    </div>
  );
}
