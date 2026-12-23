import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BN_WEEKDAYS = ['রবিবার', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'];

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatMmDd(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[1]}/${parts[2]}`;
}

type ReferTab = 'overview' | 'rewards' | 'income' | 'records' | 'invitees';

const PODIUM_LEADERS = [
  {
    rank: '2nd',
    name: 'mo*****a',
    amount: '৳ 1,446,485.77',
    ringBg: 'bg-[#2EC492]',
    shirt: '#1E293B',
    hair: '#3B2314',
    skin: '#F3C6A5',
    size: 'w-16 h-16',
  },
  {
    rank: '1st',
    name: 'at*****d',
    amount: '৳ 4,647,223.00',
    ringBg: 'bg-[#FCD34D]',
    shirt: '#0EA5E9',
    hair: '#1E293B',
    skin: '#F3C6A5',
    size: 'w-20 h-20',
  },
  {
    rank: '3rd',
    name: 'vi*****a',
    amount: '৳ 336,941.00',
    ringBg: 'bg-[#FCD34D]',
    shirt: '#F97316',
    hair: '#27272A',
    skin: '#F3C6A5',
    size: 'w-16 h-16',
  },
];

const LEVEL_BENEFITS = [
  { level: 1, inviteBonus: '588', depositCommission: '0.3%', bettingCommission: '0.5%' },
  { level: 2, inviteBonus: '1588', depositCommission: '0.5%', bettingCommission: '0.7%' },
  { level: 3, inviteBonus: '3988', depositCommission: '0.8%', bettingCommission: '1.0%' },
  { level: 4, inviteBonus: '8888', depositCommission: '1.2%', bettingCommission: '1.5%' },
];

const REWARD_TIERS = [
  { target: 5, reward: 388, variant: 'medal-red' as const },
  { target: 20, reward: 1588, variant: 'medal-green' as const },
  { target: 50, reward: 3988, variant: 'medal-blue' as const },
  { target: 100, reward: 8888, variant: 'medal-star-purple' as const },
  { target: 200, reward: 16888, variant: 'medal-star-cyan' as const },
  { target: 500, reward: 39888, variant: 'trophy-star' as const },
  { target: 1000, reward: 81888, variant: 'trophy-cup' as const },
  { target: 5000, reward: 418888, variant: 'trophy-diamond' as const },
  { target: 10000, reward: 818888, variant: 'crown' as const },
  { target: 50000, reward: 3888888, variant: 'crown' as const },
  { target: 100000, reward: 7888888, variant: 'crown' as const },
  { target: 200000, reward: 18888888, variant: 'crown' as const },
];

function PodiumAvatar({
  ringBg,
  shirt,
  hair,
  skin,
  size,
}: {
  ringBg: string;
  shirt: string;
  hair: string;
  skin: string;
  size: string;
}) {
  return (
    <div
      className={`${size} rounded-full border-[3px] border-white ${ringBg} overflow-hidden flex items-end justify-center shadow-md`}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <path d="M16 80 C18 58 62 58 64 80 Z" fill={shirt} />
        <rect x="34" y="46" width="12" height="12" rx="4" fill={skin} />
        <circle cx="40" cy="30" r="18" fill={hair} />
        <circle cx="40" cy="34" r="14" fill={skin} />
        <path d="M25 30 C26 16 54 16 55 30 C49 24 31 24 25 30 Z" fill={hair} />
        <circle cx="35" cy="34" r="1.8" fill="#1F2937" />
        <circle cx="45" cy="34" r="1.8" fill="#1F2937" />
        <path
          d="M36 40 Q40 43 44 40"
          stroke="#9A3412"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function TierMedalSvg({
  variant,
}: {
  variant:
    | 'medal-red'
    | 'medal-green'
    | 'medal-blue'
    | 'medal-star-purple'
    | 'medal-star-cyan'
    | 'trophy-star'
    | 'trophy-cup'
    | 'trophy-diamond'
    | 'crown';
}) {
  if (variant === 'trophy-star') {
    return (
      <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
        <rect x="18" y="52" width="28" height="7" rx="2" fill="#475569" />
        <rect x="23" y="46" width="18" height="7" rx="1.5" fill="#93A3B8" />
        <polygon
          points="32,6 39,21 55,23 43,34 46,50 32,42 18,50 21,34 9,23 25,21"
          fill="#FCD34D"
          stroke="#F59E0B"
          strokeWidth="1.5"
        />
        <polygon points="32,6 39,21 32,29" fill="#FDE68A" />
      </svg>
    );
  }
  if (variant === 'trophy-cup') {
    return (
      <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
        <path
          d="M16 14 H10 C8 14 7 24 14 28 L18 30 M48 14 H54 C56 14 57 24 50 28 L46 30"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M18 10 H46 L43 32 C42 40 37 44 32 44 C27 44 22 40 21 32 Z" fill="#FCD34D" />
        <rect x="29" y="44" width="6" height="8" fill="#F59E0B" />
        <rect x="20" y="52" width="24" height="7" rx="2" fill="#CBD5E1" />
        <polygon points="32,19 34.5,24 40,25 36,29 37,34 32,31.5 27,34 28,29 24,25 29.5,24" fill="#FFFBEB" />
      </svg>
    );
  }
  if (variant === 'trophy-diamond') {
    return (
      <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
        <polygon points="20,10 44,10 52,20 32,40 12,20" fill="#2DD4BF" />
        <polygon points="20,10 44,10 40,20 24,20" fill="#99F6E4" />
        <polygon points="24,20 40,20 32,40" fill="#0D9488" />
        <rect x="29" y="38" width="6" height="8" fill="#94A3B8" />
        <rect x="20" y="46" width="24" height="12" rx="2" fill="#E2E8F0" />
        <polygon points="32,48 33.8,51.5 37.5,52 34.8,54.5 35.5,58 32,56.2 28.5,58 29.2,54.5 26.5,52 30.2,51.5" fill="#14B8A6" />
      </svg>
    );
  }
  if (variant === 'crown') {
    return (
      <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
        <path d="M12 44 L10 20 L23 32 L32 16 L41 32 L54 20 L52 44 Z" fill="#FCD34D" />
        <rect x="12" y="44" width="40" height="7" rx="2" fill="#F59E0B" />
        <circle cx="10" cy="18" r="3" fill="#EF4444" />
        <circle cx="32" cy="14" r="3.5" fill="#EF4444" />
        <circle cx="54" cy="18" r="3" fill="#EF4444" />
        <circle cx="22" cy="39" r="2" fill="#F59E0B" />
        <circle cx="32" cy="39" r="2" fill="#F59E0B" />
        <circle cx="42" cy="39" r="2" fill="#F59E0B" />
      </svg>
    );
  }

  const ribbonColor =
    variant === 'medal-red'
      ? '#EF4444'
      : variant === 'medal-green'
        ? '#34D399'
        : variant === 'medal-blue'
          ? '#60A5FA'
          : variant === 'medal-star-purple'
            ? '#6366F1'
            : '#22D3EE';

  const medalColor =
    variant === 'medal-star-cyan' ? '#FDE047' : variant === 'medal-green' || variant === 'medal-blue' ? '#FBBF24' : '#FCD34D';

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
      <polygon points="16,8 28,8 32,30 22,30" fill={ribbonColor} />
      <polygon points="48,8 36,8 32,30 42,30" fill={ribbonColor} opacity="0.82" />
      {variant === 'medal-star-cyan' ? (
        <polygon
          points="32,26 37,37 49,39 40,47 42,59 32,53 22,59 24,47 15,39 27,37"
          fill={medalColor}
          stroke="#F59E0B"
          strokeWidth="1.5"
        />
      ) : (
        <>
          <circle cx="32" cy="43" r="15" fill={medalColor} stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="32" cy="43" r="11" fill="#FDE68A" opacity="0.7" />
        </>
      )}
      {variant === 'medal-star-purple' && (
        <polygon
          points="32,34 34.5,40 41,40.5 36,44.5 37.5,51 32,47.5 26.5,51 28,44.5 23,40.5 29.5,40"
          fill="#F59E0B"
        />
      )}
    </svg>
  );
}

function EmptyInboxSvg() {
  return (
    <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
      <svg viewBox="0 0 140 110" className="w-32 h-28">
        <circle cx="24" cy="30" r="2.5" fill="#1890FF" opacity="0.6" />
        <circle cx="105" cy="18" r="3" fill="#1890FF" opacity="0.7" />
        <path d="M48 16 L50 20 L54 22 L50 24 L48 28 L46 24 L42 22 L46 20 Z" fill="#1890FF" />
        <path d="M116 42 L118 46 L122 48 L118 50 L116 54 L114 50 L110 48 L114 46 Z" fill="#1890FF" opacity="0.75" />
        <polygon points="82,28 106,18 96,42 89,35" fill="#1890FF" />
        <path
          d="M64 62 C55 46 82 40 74 56 C69 64 82 46 89 36"
          fill="none"
          stroke="#1890FF"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <polygon points="34,62 46,48 94,48 106,62" fill="none" stroke="#1890FF" strokeWidth="2.5" strokeLinejoin="round" />
        <path
          d="M34 62 H56 C58 70 82 70 84 62 H106 V92 C106 94 104 96 102 96 H38 C36 96 34 94 34 92 Z"
          fill="#F0F8FF"
          stroke="#1890FF"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
      <p className="text-base font-semibold text-[#1890FF]">কোন ডেটা নেই</p>
    </div>
  );
}

function DiamondVipBadge({ level }: { level: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <svg viewBox="0 0 64 56" className="w-12 h-11">
        <polygon points="18,6 46,6 58,20 32,50 6,20" fill="#60A5FA" />
        <polygon points="18,6 46,6 42,20 22,20" fill="#BFDBFE" />
        <polygon points="22,20 42,20 32,50" fill="#2563EB" />
        <polygon points="6,20 22,20 32,50" fill="#3B82F6" />
        <polygon points="42,20 58,20 32,50" fill="#1D4ED8" />
        <text
          x="32"
          y="33"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="15"
          fontWeight="bold"
          fontFamily="sans-serif"
        >
          V
        </text>
      </svg>
      <span className="text-xs font-bold italic text-[#2B2D42]">Level {level}</span>
    </div>
  );
}

function DeterministicQrSvg({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = [];
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number) => {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
      const lr = r >= size - 7 ? r - (size - 7) : r;
      const lc = c >= size - 7 ? c - (size - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        const finder = isFinder(r, c);
        if (finder !== null) {
          row.push(finder);
        } else {
          hash ^= r * 31 + c * 17;
          hash = Math.imul(hash, 16777619);
          row.push(Math.abs(hash) % 10 < 5);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox="0 0 21 21" className="w-20 h-20 bg-white p-1" shapeRendering="crispEdges">
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111827" /> : null
        )
      )}
    </svg>
  );
}

export function ReferPage() {
  const { user, wallet, referrals, openAuthModal, setActivePage } = useAuth();
  const [activeTab, setActiveTab] = useState<ReferTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [claimedTiers, setClaimedTiers] = useState<number[]>([]);
  const [benefitSlideIdx, setBenefitSlideIdx] = useState(1);
  const [calcInvitees, setCalcInvitees] = useState(1);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  const now = new Date();
  const todayStr = toLocalIsoDate(now);
  const monthPrefix = todayStr.slice(0, 7);

  // Records & Invitees filter state
  const [recordFilter, setRecordFilter] = useState<'invite' | 'achievement' | 'rebate' | 'all'>('invite');
  const [recordStartDate, setRecordStartDate] = useState<string | null>(todayStr);
  const [recordEndDate, setRecordEndDate] = useState<string | null>(todayStr);
  const [inviteeFilter, setInviteeFilter] = useState<'all' | 'qualified'>('all');
  const [inviteeStartDate, setInviteeStartDate] = useState<string | null>(todayStr);
  const [inviteeEndDate, setInviteeEndDate] = useState<string | null>(todayStr);

  // Calendar Bottom-Sheet Modal State
  const [calendarTarget, setCalendarTarget] = useState<'records' | 'invitees' | null>(null);
  const [tempStartDate, setTempStartDate] = useState<string | null>(todayStr);
  const [tempEndDate, setTempEndDate] = useState<string | null>(todayStr);
  const [calendarViewMonth, setCalendarViewMonth] = useState<Date>(
    () => new Date(now.getFullYear(), now.getMonth(), 1)
  );

  const referralCode = user?.referralCode || 'BDK99VIP';
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${referralCode}`
      : `https://bdking99.app/?ref=${referralCode}`;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = toLocalIsoDate(yesterdayDate);

  const todayReferrals = referrals.filter((r) => r.createdAt.startsWith(todayStr));
  const yesterdayReferrals = referrals.filter((r) => r.createdAt.startsWith(yesterdayStr));
  const monthReferrals = referrals.filter((r) => r.createdAt.startsWith(monthPrefix));

  const todayEarnings = todayReferrals.reduce((sum, r) => sum + r.bonusCoins, 0);
  const yesterdayEarnings = yesterdayReferrals.reduce((sum, r) => sum + r.bonusCoins, 0);
  const totalBonusEarned = referrals.reduce((sum, r) => sum + r.bonusCoins, 0);
  const bettingRebate = Number(((wallet?.totalWagered || 0) * 0.0025).toFixed(2));
  const vipTierLevel = referrals.length >= 20 ? 3 : referrals.length >= 5 ? 2 : 1;

  const openCalendarModal = (target: 'records' | 'invitees') => {
    const start = target === 'records' ? recordStartDate : inviteeStartDate;
    const end = target === 'records' ? recordEndDate : inviteeEndDate;
    setTempStartDate(start);
    setTempEndDate(end || start);
    if (start) {
      const [y, m] = start.split('-').map(Number);
      if (y && m) {
        setCalendarViewMonth(new Date(y, m - 1, 1));
      }
    } else {
      setCalendarViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }
    setCalendarTarget(target);
  };

  const handleCalendarDayClick = (iso: string) => {
    if (!tempStartDate || (tempStartDate && tempEndDate && tempStartDate !== tempEndDate)) {
      setTempStartDate(iso);
      setTempEndDate(iso);
    } else if (iso < tempStartDate) {
      setTempStartDate(iso);
      setTempEndDate(tempStartDate);
    } else {
      setTempEndDate(iso);
    }
  };

  const handleConfirmCalendar = () => {
    const finalStart = tempStartDate;
    const finalEnd = tempEndDate || tempStartDate;
    if (calendarTarget === 'records') {
      setRecordStartDate(finalStart);
      setRecordEndDate(finalEnd);
    } else if (calendarTarget === 'invitees') {
      setInviteeStartDate(finalStart);
      setInviteeEndDate(finalEnd);
    }
    setCalendarTarget(null);
  };

  const calendarCells = useMemo(() => {
    const year = calendarViewMonth.getFullYear();
    const month = calendarViewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);

    const cells: { iso: string; dayNum: number; inMonth: boolean; isFuture: boolean }[] = [];
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = toLocalIsoDate(d);
      cells.push({
        iso,
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
        isFuture: iso > todayStr,
      });
    }
    return cells;
  }, [calendarViewMonth, todayStr]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleCopyText = async (text: string, msg: string) => {
    if (!user) {
      openAuthModal('register');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast(msg);
    }
  };

  const handleClaimTier = (target: number, reward: number) => {
    if (referrals.length < target) {
      showToast(`এই পুরস্কারের জন্য মোট ${target} জন বৈধ আমন্ত্রিত প্রয়োজন (বর্তমান: ${referrals.length})।`);
      return;
    }
    if (!claimedTiers.includes(target)) {
      setClaimedTiers((prev) => [...prev, target]);
      showToast(`অভিনন্দন! ৳ ${reward.toLocaleString()} টিয়ার পুরস্কার সফলভাবে গৃহীত হয়েছে।`);
    }
  };

  const recentRewardRows = useMemo(() => {
    const userRows = referrals.slice(0, 3).map((r) => ({
      id: r.id,
      maskedUser:
        r.referredUsername.length > 3
          ? `${r.referredUsername.slice(0, 2)}*****${r.referredUsername.slice(-1)}`
          : `${r.referredUsername}***`,
      status: 'গৃহীত',
      amount: `৳ ${r.bonusCoins.toLocaleString()}.00`,
    }));

    if (userRows.length >= 3) return userRows;

    const fallbackRows = [
      { id: 'sim-1', maskedUser: '01*******8', status: 'গৃহীত', amount: '৳ 308.00' },
      { id: 'sim-2', maskedUser: '01*******4', status: 'গৃহীত', amount: '৳ 308.00' },
      { id: 'sim-3', maskedUser: '01*******5', status: 'গৃহীত', amount: '৳ 308.00' },
    ];
    return [...userRows, ...fallbackRows].slice(0, 3);
  }, [referrals]);

  const filteredRecords = useMemo(() => {
    if (recordFilter === 'achievement' || recordFilter === 'rebate') return [];
    if (!recordStartDate) return referrals;
    const end = recordEndDate || recordStartDate;
    return referrals.filter((r) => {
      const d = r.createdAt.slice(0, 10);
      return d >= recordStartDate && d <= end;
    });
  }, [recordFilter, recordStartDate, recordEndDate, referrals]);

  const filteredRecordsTotal = filteredRecords.reduce((sum, r) => sum + r.bonusCoins, 0);

  const filteredInvitees = useMemo(() => {
    if (!inviteeStartDate) return referrals;
    const end = inviteeEndDate || inviteeStartDate;
    return referrals.filter((r) => {
      const d = r.createdAt.slice(0, 10);
      return d >= inviteeStartDate && d <= end;
    });
  }, [inviteeStartDate, inviteeEndDate, referrals]);

  return (
    <div className="min-h-[calc(100vh-56px)] lg:min-h-0 bg-[#FFFFFF] text-[#1E2430] lg:rounded-2xl lg:overflow-hidden lg:shadow-2xl lg:max-w-lg lg:mx-auto border-0 lg:border lg:border-white/10 flex flex-col">
      {/* Compact Dark Teal-Navy Header Bar */}
      <div className="bg-[#0B2836] text-white h-[42px] px-3 flex items-center justify-between sticky top-0 z-20 shrink-0">
        <button
          type="button"
          onClick={() => setActivePage('home')}
          aria-label="Back to Home"
          className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-white" />
        </button>
        <h1 className="font-sans text-[14px] font-semibold tracking-normal">
          বন্ধুদের আমন্ত্রণ জানান
        </h1>
        <div className="w-7" />
      </div>

      {/* Compact Horizontal 5-Tab Strip */}
      <div className="bg-white border-b border-gray-200 px-1.5 flex items-center justify-between gap-0.5 overflow-x-auto shrink-0">
        {[
          { id: 'overview' as ReferTab, label: 'সংক্ষিপ্ত বর্ণনা' },
          { id: 'rewards' as ReferTab, label: 'পুরস্কার' },
          { id: 'income' as ReferTab, label: 'আয়' },
          { id: 'records' as ReferTab, label: 'রেকর্ডস' },
          { id: 'invitees' as ReferTab, label: 'আমন্ত্রিতদের তালিকা' },
        ].map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`py-2 px-2 text-[11.5px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0 ${
                isActive
                  ? 'border-[#1890FF] text-[#1890FF] font-semibold'
                  : 'border-transparent text-[#2B303A] hover:text-[#1890FF]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {toast && (
        <div className="mx-2.5 mt-2 p-2 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-medium flex items-center gap-1.5 shrink-0">
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: সংক্ষিপ্ত বর্ণনা */}
      {activeTab === 'overview' && (
        <div className="p-2.5 space-y-2.5 pb-6 bg-[#F4F6F9] flex-1">
          <div className="rounded-xl bg-[#EAEFF6] border border-[#DCE3EE] p-2.5 space-y-2">
            <p className="text-[12px] font-semibold text-[#4E2A8E]">
              আপনার বন্ধুদের সাথে ভাগ করুন
            </p>

            <div className="flex items-start gap-2.5">
              <div className="shrink-0 flex flex-col items-center rounded-md overflow-hidden shadow-xs border border-gray-200 bg-white">
                <DeterministicQrSvg seed={shareUrl} />
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      referralCode,
                      `রেফারেল কোড (${referralCode}) সংরক্ষণ ও কপি হয়েছে!`
                    )
                  }
                  className="w-full bg-[#4E2A8E] hover:bg-[#3D1E73] text-white text-[9.5px] font-medium py-0.5 px-1 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-2.5 h-2.5" />
                  কোড সংরক্ষণ
                </button>
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="bg-white rounded-full pl-2.5 pr-1 py-1 flex items-center justify-between gap-1.5 shadow-xs border border-gray-200">
                  <span className="text-[10.5px] tabular-nums text-[#222222] truncate">
                    {shareUrl}
                  </span>
                  <button
                    type="button"
                    aria-label="লিঙ্ক কপি করুন"
                    onClick={() => void handleCopyText(shareUrl, 'ইনভাইট লিঙ্ক কপি হয়েছে!')}
                    className="w-6 h-6 rounded-full bg-[#3C1E78] hover:bg-[#2F1561] text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { label: 'WhatsApp', bg: 'bg-[#25D366]', Icon: MessageCircle, text: 'W' },
                    { label: 'Facebook', bg: 'bg-[#1877F2]', Icon: Share2, text: 'f' },
                    { label: 'Telegram', bg: 'bg-[#229ED9]', Icon: Send, text: '' },
                    { label: 'SMS', bg: 'bg-[#34C759]', Icon: MessageCircle, text: '' },
                    { label: 'X', bg: 'bg-[#111827]', Icon: Share2, text: '𝕏' },
                    { label: 'LINE', bg: 'bg-[#06C755]', Icon: MessageCircle, text: 'LINE' },
                  ].map((s) => {
                    const SocialIcon = s.Icon;
                    return (
                      <button
                        key={s.label}
                        type="button"
                        title={`${s.label}-এ শেয়ার করুন`}
                        onClick={() =>
                          void handleCopyText(
                            shareUrl,
                            `${s.label}-এ শেয়ারের জন্য লিঙ্ক কপি হয়েছে!`
                          )
                        }
                        className={`w-8 h-8 rounded-lg ${s.bg} text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-xs hover:brightness-110 transition-all cursor-pointer`}
                      >
                        {s.text ? (
                          <span className={s.text === 'LINE' ? 'text-[8.5px]' : 'text-xs'}>
                            {s.text}
                          </span>
                        ) : (
                          <SocialIcon className="w-3.5 h-3.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[10.5px] text-[#4B5563]">
                  আপনার কোড:{' '}
                  <strong className="tabular-nums text-[#4E2A8E]">{referralCode}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-gradient-to-br from-[#56C6FF] to-[#1D99FF] text-white py-2 px-2.5 text-center shadow-sm">
              <p className="text-[11px] font-medium text-white/95">আজকের আয়</p>
              <p className="tabular-nums text-base font-bold mt-0.5">
                ৳ {todayEarnings.toLocaleString()}.00
              </p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-[#A684F8] to-[#7D55EB] text-white py-2 px-2.5 text-center shadow-sm">
              <p className="text-[11px] font-medium text-white/95">গতকালের আয়</p>
              <p className="tabular-nums text-base font-bold mt-0.5">
                ৳ {yesterdayEarnings.toLocaleString()}.00
              </p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-[#A684F8] to-[#7D55EB] text-white py-2 px-2.5 text-center shadow-sm">
              <p className="text-[11px] font-medium text-white/95">সূচিপত্রধারী</p>
              <p className="tabular-nums text-base font-bold mt-0.5">{referrals.length}</p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-[#56C6FF] to-[#1D99FF] text-white py-2 px-2.5 text-center shadow-sm">
              <p className="text-[11px] font-medium text-white/95">যোগ্য পরিচায়করা</p>
              <p className="tabular-nums text-base font-bold mt-0.5">{referrals.length}</p>
            </div>
          </div>

          <h2 className="font-sans text-center text-[17px] font-bold text-[#1E2430] pt-0.5">
            লিডারবোর্ড
          </h2>

          <div className="rounded-2xl bg-gradient-to-b from-[#3BB4FF] via-[#677AF5] to-[#793CE6] p-3 text-white shadow-md space-y-3">
            <div className="grid grid-cols-3 items-end gap-2 pt-1.5">
              {PODIUM_LEADERS.map((p, idx) => (
                <div
                  key={p.rank}
                  className={`flex flex-col items-center text-center ${idx === 1 ? '-mt-2' : ''}`}
                >
                  <div className="relative mb-1">
                    <PodiumAvatar
                      ringBg={p.ringBg}
                      shirt={p.shirt}
                      hair={p.hair}
                      skin={p.skin}
                      size={p.size}
                    />
                    <span
                      className={`absolute -top-1 -left-1 text-sm font-black drop-shadow ${
                        idx === 0
                          ? 'text-white'
                          : idx === 1
                            ? 'text-[#F59E0B]'
                            : 'text-[#F97316]'
                      }`}
                    >
                      {p.rank}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-medium text-white/95">{p.name}</p>
                  <p className="tabular-nums text-[10.5px] font-bold text-white">{p.amount}</p>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-0.5">
              <p className="text-center text-[14px] font-bold text-white">
                যে ব্যক্তি পুরস্কৃত হয়েছে
              </p>
              <div className="space-y-1.5">
                {recentRewardRows.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-full bg-white/85 text-[#1F2430] px-3.5 py-1.5 grid grid-cols-3 items-center text-[11px] font-semibold shadow-xs"
                  >
                    <span className="tabular-nums text-left truncate">{row.maskedUser}</span>
                    <span className="text-center text-[#374151]">{row.status}</span>
                    <span className="tabular-nums text-right font-bold">{row.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* প্রাপ্ত পুরস্কার (4 Claimed Rewards Cards) */}
          <h2 className="font-sans text-center text-[17px] font-bold text-[#1E2430] pt-1">
            প্রাপ্ত পুরস্কার
          </h2>

          <div className="space-y-2">
            {/* 1. আমন্ত্রণ পুরস্কার */}
            <div className="rounded-xl bg-[#EDF2F9] border border-[#E2E8F2] px-3.5 py-2.5 flex items-center gap-3.5 shadow-xs">
              <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0">
                <polygon
                  points="36,6 41,17 53,19 44,27 46,39 36,33 26,39 28,27 19,19 31,17"
                  fill="#FDE047"
                  stroke="#F59E0B"
                  strokeWidth="1.2"
                />
                <rect x="6" y="34" width="8" height="20" rx="2" fill="#3B82F6" />
                <path
                  d="M14 40 H30 C35 40 38 43 38 46 C38 49 34 51 28 51 H14 Z"
                  fill="#FED7AA"
                />
                <path d="M14 44 H42 C45 44 47 46 47 48 C47 50 44 52 40 52 H14 Z" fill="#FDBA74" />
              </svg>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#5A6577]">আমন্ত্রণ পুরস্কার</p>
                <p className="tabular-nums text-[16px] font-bold text-[#3C1E78] leading-tight">
                  ৳ 14,623,107.60
                </p>
                <p className="tabular-nums text-[10.5px] text-[#6B7280] mt-0.5">20614 দাবিত</p>
              </div>
            </div>

            {/* 2. সাফল্য পুরস্কার */}
            <div className="rounded-xl bg-[#EDF2F9] border border-[#E2E8F2] px-3.5 py-2.5 flex items-center gap-3.5 shadow-xs">
              <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0">
                <rect x="20" y="6" width="24" height="14" rx="2" fill="#6366F1" />
                <rect x="27" y="6" width="10" height="14" fill="#A5B4FC" />
                <circle cx="32" cy="39" r="16" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
                <circle cx="32" cy="39" r="11" fill="#FDE68A" />
                <polygon
                  points="32,30 34.5,35.5 40.5,36 36,40 37.5,46 32,43 26.5,46 28,40 23.5,36 29.5,35.5"
                  fill="#F59E0B"
                />
              </svg>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#5A6577]">সাফল্য পুরস্কার</p>
                <p className="tabular-nums text-[16px] font-bold text-[#3C1E78] leading-tight">
                  ৳ 6,615,312.00
                </p>
                <p className="tabular-nums text-[10.5px] text-[#6B7280] mt-0.5">82302 দাবিত</p>
              </div>
            </div>

            {/* 3. জমা ছাড়া */}
            <div className="rounded-xl bg-[#EDF2F9] border border-[#E2E8F2] px-3.5 py-2.5 flex items-center gap-3.5 shadow-xs">
              <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0">
                <rect x="38" y="18" width="16" height="32" rx="2" fill="#CBD5E1" />
                <path d="M18 22 H38 L44 50 C44 53 40 55 34 55 H22 C16 55 12 53 12 50 Z" fill="#22C55E" />
                <path d="M22 14 L28 22 L34 14 Z" fill="#16A34A" />
                <circle cx="20" cy="44" r="10" fill="#FBBF24" stroke="#F59E0B" strokeWidth="1.5" />
                <circle cx="20" cy="44" r="5" fill="#FDE68A" />
                <rect x="34" y="48" width="14" height="5" rx="2" fill="#F59E0B" />
              </svg>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#5A6577]">জমা ছাড়া</p>
                <p className="tabular-nums text-[16px] font-bold text-[#3C1E78] leading-tight">
                  ৳ 10,307,557.03
                </p>
                <p className="tabular-nums text-[10.5px] text-[#6B7280] mt-0.5">431974 দাবিত</p>
              </div>
            </div>

            {/* 4. বেটিং রিবেট */}
            <div className="rounded-xl bg-[#EDF2F9] border border-[#E2E8F2] px-3.5 py-2.5 flex items-center gap-3.5 shadow-xs">
              <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0">
                <circle cx="34" cy="28" r="17" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
                <polygon points="34,20 41,25 38,33 30,33 27,25" fill="#94A3B8" />
                <rect x="10" y="28" width="10" height="24" rx="2" fill="#FBBF24" />
                <rect x="20" y="34" width="26" height="16" rx="2" fill="#22C55E" />
                <circle cx="33" cy="42" r="5" fill="#FDE047" />
                <text x="33" y="45" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#15803D">
                  $
                </text>
              </svg>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#5A6577]">বেটিং রিবেট</p>
                <p className="tabular-nums text-[16px] font-bold text-[#3C1E78] leading-tight">
                  ৳ 13,147,138.83
                </p>
                <p className="tabular-nums text-[10.5px] text-[#6B7280] mt-0.5">800171841 দাবিত</p>
              </div>
            </div>
          </div>

          {/* আমার স্তর (My Level + Monthly Progress + 3-Column Commission Carousel) */}
          <div className="space-y-2 pt-0.5">
            <div className="rounded-xl bg-gradient-to-br from-[#CEDFF3] via-[#EBF4FD] to-[#C8DCF2] border border-[#D4E3F5] p-3 relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11.5px] font-semibold text-[#1E293B]">আমার স্তর</p>
                  <p className="text-[17px] font-extrabold text-[#1E293B] mt-3">
                    Level {vipTierLevel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRulesModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D8B4FE] hover:bg-[#C084FC] text-[#1E1B4B] text-[11px] font-semibold shadow-xs cursor-pointer"
                >
                  <span className="w-4 h-4 rounded-full bg-[#1E1B4B] text-white text-[9px] flex items-center justify-center font-bold">
                    ••
                  </span>
                  নিয়ম
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-gradient-to-r from-[#E9D5FF] to-[#D8B4FE] p-2.5 space-y-2">
              {[
                {
                  label: 'মাসিক যোগ্য আমন্ত্রিত',
                  current: monthReferrals.length,
                  target: 20,
                  display: `${monthReferrals.length}/20`,
                },
                {
                  label: 'মাসিক জমার পরিমাণ',
                  current: Math.min(20000, Math.round(wallet?.totalDeposited || 0)),
                  target: 20000,
                  display: `${Math.round(wallet?.totalDeposited || 0)}/20000`,
                },
                {
                  label: 'মাসিক বৈধ বাজি',
                  current: Math.min(200000, Number((wallet?.totalWagered || 0).toFixed(2))),
                  target: 200000,
                  display: `${Number((wallet?.totalWagered || 0).toFixed(2))}/200000`,
                },
              ].map((m) => {
                const pct = Math.min(100, Math.round((m.current / m.target) * 100));
                return (
                  <div key={m.label} className="grid grid-cols-12 items-center gap-2 text-[10.5px]">
                    <span className="col-span-5 font-semibold text-[#1E1B4B] leading-tight">
                      {m.label}
                    </span>
                    <div className="col-span-4 h-1.5 rounded-full bg-white/60 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#7C3AED]"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <span className="col-span-3 text-right tabular-nums font-bold text-[#1E1B4B]">
                      {m.display}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 3-Column Commission Benefit Carousel Card */}
            <div className="rounded-xl bg-[#F0F4FA] border border-[#DCE4F0] p-2.5 space-y-2">
              <div className="grid grid-cols-3 divide-x divide-gray-200 text-center">
                <div className="px-1 flex flex-col items-center gap-0.5">
                  <span className="text-amber-400 text-base leading-none">★</span>
                  <span className="text-[10px] text-[#5A6577]">আমন্ত্রণ বোনাস</span>
                  <span className="tabular-nums text-[12px] font-bold text-[#1E2430]">
                    {LEVEL_BENEFITS[benefitSlideIdx].inviteBonus}
                  </span>
                </div>
                <div className="px-1 flex flex-col items-center gap-0.5">
                  <span className="text-amber-500 text-sm leading-none font-bold">↻</span>
                  <span className="text-[10px] text-[#5A6577]">ডিপোজিট কমিশন</span>
                  <span className="tabular-nums text-[12px] font-bold text-[#1E2430]">
                    {LEVEL_BENEFITS[benefitSlideIdx].depositCommission}
                  </span>
                </div>
                <div className="px-1 flex flex-col items-center gap-0.5">
                  <span className="text-amber-500 text-sm leading-none font-bold">🪙</span>
                  <span className="text-[10px] text-[#5A6577]">বেটিং কমিশন</span>
                  <span className="tabular-nums text-[12px] font-bold text-[#1E2430]">
                    {LEVEL_BENEFITS[benefitSlideIdx].bettingCommission}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {LEVEL_BENEFITS.map((b, idx) => (
                  <button
                    key={b.level}
                    type="button"
                    aria-label={`Level ${b.level} rates`}
                    onClick={() => setBenefitSlideIdx(idx)}
                    className={`rounded-full transition-all cursor-pointer ${
                      benefitSlideIdx === idx
                        ? 'w-2.5 h-1.5 bg-[#3B82F6]'
                        : 'w-1.5 h-1.5 bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* আয় হিসাবনিকেতন (Income Calculator Card) */}
          <div className="rounded-xl bg-gradient-to-br from-[#F05A7E] via-[#7A44C8] to-[#1A1FA8] p-3.5 text-white shadow-md space-y-3">
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
                <polygon points="8,24 32,8 56,24" fill="#FBBF24" />
                <rect x="14" y="14" width="36" height="28" rx="3" fill="#10B981" />
                <circle cx="32" cy="26" r="8" fill="#059669" />
                <text x="32" y="30" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#FDE047">
                  $
                </text>
                <path d="M8 24 L32 40 L56 24 V54 H8 Z" fill="#FACC15" />
                <path d="M8 54 L26 38 M56 54 L38 38" stroke="#EAB308" strokeWidth="2" />
              </svg>
              <div className="text-[20px] font-extrabold leading-tight drop-shadow-sm">
                <p>আয়</p>
                <p>হিসাবনিকেতন</p>
              </div>
            </div>

            <div className="text-center space-y-1">
              <p className="tabular-nums text-[17px] font-bold text-[#FBBF24]">
                ৳ {(calcInvitees * 532).toLocaleString()}.00
              </p>
              <p className="text-[11px] font-medium text-white/95">
                <span className="tabular-nums text-[#FBBF24] font-bold mr-1">
                  {calcInvitees}
                </span>
                কুশল ব্যবহারকারী আমন্ত্রণ করুন, প্রত্যাশিত রাজস্ব
              </p>
            </div>

            <div className="px-1 pt-0.5">
              <input
                type="range"
                min={1}
                max={100}
                value={calcInvitees}
                onChange={(e) => setCalcInvitees(Number(e.target.value))}
                aria-label="আমন্ত্রিত ব্যবহারকারীর সংখ্যা"
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-[#1E1B4B]/60 accent-[#38BDF8]"
              />
            </div>
          </div>

          {/* বন্ধুদের সাথে মজা, সাথে বাড়তি আয়! (Promo Info Cards) */}
          <h2 className="font-sans text-center text-[15px] font-bold text-[#1E2430] pt-0.5">
            বন্ধুদের সাথে মজা, সাথে বাড়তি আয়!
          </h2>

          <div className="rounded-xl bg-[#EAF4F0] p-3 text-center">
            <p className="text-[13.5px] font-bold text-[#0F4C3A] leading-snug">
              BDKING99 — খেলা, বোনাস ও পুরস্কার একসাথে!
            </p>
          </div>

          <div className="rounded-xl bg-[#F1F3F6] p-3 space-y-1">
            <p className="text-[12.5px] font-bold text-[#1E3A8A]">🎮 বিনোদনে ভরপুর</p>
            <p className="text-[11.5px] text-[#4B5563]">
              স্লট, ফিশিং ও স্পোর্টস—পছন্দের খেলা বেছে নিন!
            </p>
          </div>

          <div className="rounded-xl bg-[#F1F3F6] p-3 space-y-1">
            <p className="text-[12.5px] font-bold text-[#1E3A8A]">🎁 বোনাসের নানা সুযোগ</p>
            <p className="text-[11.5px] text-[#4B5563]">
              বিশেষ অফার, VIP সুবিধা ও মিস্ট্রি পুরস্কার!
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: পুরস্কার (7 Milestone Reward Tiers matching Screenshot_20261206-171042) */}
      {activeTab === 'rewards' && (
        <div className="p-3 space-y-2.5 pb-6 bg-white flex-1">
          {REWARD_TIERS.map((tier) => {
            const count = referrals.length;
            const unlocked = count >= tier.target;
            const claimed = claimedTiers.includes(tier.target);
            return (
              <div
                key={tier.target}
                className="rounded-xl bg-[#F2F5FA] border border-[#E5EAF2] px-3 py-3 flex items-center justify-between gap-2.5"
              >
                <TierMedalSvg variant={tier.variant} />

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-[12.5px] font-medium text-[#5A6577] leading-snug">
                    মোট {tier.target} টির বেশি বৈধ আমন্ত্রিত।
                  </p>
                  <div className="flex items-center gap-1.5 text-[#5A6577]">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#CBD5E1] text-[9px] font-bold text-[#475569]">
                      ৳
                    </span>
                    <span className="tabular-nums text-[13px] font-semibold">
                      {tier.reward.toLocaleString()}.00
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1 shrink-0">
                  <p className="tabular-nums text-xs font-medium text-[#6B7280]">
                    <span className="text-sm font-bold text-[#6D5CE7]">{count}</span> /{' '}
                    {tier.target}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleClaimTier(tier.target, tier.reward)}
                    className={`min-w-[72px] py-1 px-3 rounded-full text-[11px] font-semibold text-white shadow-xs transition-all cursor-pointer ${
                      claimed
                        ? 'bg-emerald-600'
                        : unlocked
                          ? 'bg-gradient-to-r from-[#10B981] to-[#059669]'
                          : 'bg-gradient-to-r from-[#5EA6FF] to-[#8C78F6]'
                    }`}
                  >
                    {claimed ? 'গৃহীত' : unlocked ? 'সংগ্রহ' : 'উপলব্ধ'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: আয় (Today's Income & Total Income Cards matching Screenshot_20261206-171049) */}
      {activeTab === 'income' && (
        <div className="p-3 space-y-3.5 pb-6 bg-white flex-1">
          {/* Card 1: আজকের আয় */}
          <div className="rounded-xl bg-[#F5F7FA] border border-[#E7ECF3] p-4 space-y-3 shadow-xs">
            <p className="text-center text-[15px] font-medium text-[#5A6577]">
              আজকের আয়:{' '}
              <span className="tabular-nums font-bold text-[#3E258E] ml-1">
                ৳ {todayEarnings.toFixed(2)}
              </span>
            </p>
            <div className="border-t border-[#E4E9F0]" />
            <div className="rounded-lg bg-[#EAEFF5] p-3 space-y-2 text-[13px]">
              {[
                { label: 'আমন্ত্রণ পুরস্কার', value: `৳ ${todayEarnings.toFixed(2)}` },
                { label: 'সাফল্য পুরস্কার', value: '৳ 0.00' },
                { label: 'জমা ছাড়া', value: '৳ 0.00' },
                { label: 'বেটিং রিবেট', value: '৳ 0.00' },
                { label: 'সূচিপত্রধারী', value: String(todayReferrals.length) },
                { label: 'যোগ্য পরিচায়করা', value: String(todayReferrals.length) },
                { label: 'জমাদানকারী', value: String(todayReferrals.length) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[#5A6577] font-medium">{row.label}</span>
                  <span className="tabular-nums font-semibold text-[#3E258E]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: মোট আয় */}
          <div className="rounded-xl bg-[#F5F7FA] border border-[#E7ECF3] p-4 space-y-3 shadow-xs">
            <p className="text-center text-[15px] font-medium text-[#5A6577]">
              মোট আয়{' '}
              <span className="tabular-nums font-bold text-[#3E258E] ml-1.5">
                ৳ {(totalBonusEarned + bettingRebate).toFixed(2)}
              </span>
            </p>
            <div className="border-t border-[#E4E9F0]" />
            <div className="rounded-lg bg-[#EAEFF5] p-3 space-y-2 text-[13px]">
              {[
                { label: 'আমন্ত্রণ পুরস্কার', value: `৳ ${totalBonusEarned.toFixed(2)}` },
                { label: 'সাফল্য পুরস্কার', value: '৳ 0.00' },
                { label: 'জমা ছাড়া', value: '৳ 0.00' },
                { label: 'বেটিং রিবেট', value: `৳ ${bettingRebate.toFixed(2)}` },
                { label: 'সূচিপত্রধারী', value: String(referrals.length) },
                { label: 'যোগ্য পরিচায়করা', value: String(referrals.length) },
                { label: 'জমাদানকারী', value: String(referrals.length) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[#5A6577] font-medium">{row.label}</span>
                  <span className="tabular-nums font-semibold text-[#3E258E]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#4B5563] px-1">
            নোট: সিস্টেমটি তথ্যগুলি ১৫ মিনিটে পর্যন্ত আপডেট করে।
          </p>
        </div>
      )}

      {/* TAB 4: রেকর্ডস (Filter bar + Table + Empty Illustration + Bottom Total Bar matching Screenshot_20261206-171053) */}
      {activeTab === 'records' && (
        <div className="flex-1 flex flex-col justify-between bg-white">
          <div>
            {/* Filter Strip */}
            <div className="p-3 flex items-center justify-between gap-2.5">
              <select
                value={recordFilter}
                onChange={(e) =>
                  setRecordFilter(e.target.value as 'invite' | 'achievement' | 'rebate' | 'all')
                }
                className="flex-1 min-h-[38px] px-3 rounded-lg border border-[#3B82F6] bg-white text-xs font-medium text-[#1890FF] focus:outline-none"
              >
                <option value="invite">আমন্ত্রণ পুরস্কার</option>
                <option value="achievement">সাফল্য পুরস্কার</option>
                <option value="rebate">বেটিং রিবেট</option>
                <option value="all">সব রেকর্ড</option>
              </select>

              <button
                type="button"
                onClick={() => openCalendarModal('records')}
                className="min-h-[38px] px-3 rounded-lg border border-[#3B82F6] bg-white text-xs font-medium text-[#1890FF] flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  {recordStartDate
                    ? `${formatMmDd(recordStartDate)}-${formatMmDd(recordEndDate || recordStartDate)}`
                    : 'সব তারিখ'}
                </span>
              </button>
            </div>

            {/* Table Header */}
            <div className="mx-3 rounded-t-md bg-[#ECEEF2] px-3 py-2 grid grid-cols-3 text-xs font-medium text-[#5A6577] text-center">
              <span>নিবন্ধনের তারিখ</span>
              <span>ব্যবহারকারীর নাম</span>
              <span>পরিমাণ</span>
            </div>

            {/* Rows or Empty State */}
            {filteredRecords.length === 0 ? (
              <EmptyInboxSvg />
            ) : (
              <div className="mx-3 divide-y divide-gray-100 border-x border-b border-gray-100">
                {filteredRecords.map((r) => (
                  <div
                    key={r.id}
                    className="px-3 py-2.5 grid grid-cols-3 text-xs text-center items-center"
                  >
                    <span className="tabular-nums text-[#6B7280]">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-semibold text-[#1E2430] truncate">
                      {r.referredUsername}
                    </span>
                    <span className="tabular-nums font-bold text-[#1890FF]">
                      +{r.bonusCoins.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Total Bar */}
          <div className="border-t border-gray-200 bg-white px-5 py-3 flex items-center justify-between text-sm">
            <span className="font-medium text-[#4B5563]">মোট</span>
            <span className="tabular-nums font-semibold text-[#374151]">
              {filteredRecordsTotal.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* TAB 5: আমন্ত্রিতদের তালিকা (VIP Diamond Card + Today/Yesterday/Month + Filter + List/Empty matching Screenshot_20261206-171057) */}
      {activeTab === 'invitees' && (
        <div className="p-3 space-y-3 pb-6 bg-white flex-1">
          {/* Top Diamond Summary Card */}
          <div className="rounded-xl bg-[#EAF2FB] border border-[#DCE7F5] p-3 grid grid-cols-12 gap-2.5 items-center">
            <div className="col-span-3 flex justify-center">
              <DiamondVipBadge level={vipTierLevel} />
            </div>

            <div className="col-span-5 space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#3B82F6] shadow-xs shrink-0 text-xs font-bold">
                  +
                </span>
                <div className="flex-1 text-center">
                  <p className="text-[10.5px] font-semibold text-[#1E3A8A]">সূচিপত্রধারী</p>
                  <div className="bg-white rounded-full py-0.5 px-2 tabular-nums text-xs font-bold text-[#2563EB]">
                    {referrals.length}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#3B82F6] shadow-xs shrink-0 text-[10px] font-bold">
                  ✓
                </span>
                <div className="flex-1 text-center">
                  <p className="text-[10.5px] font-semibold text-[#1E3A8A]">যোগ্য পরিচায়করা</p>
                  <div className="bg-white rounded-full py-0.5 px-2 tabular-nums text-xs font-bold text-[#2563EB]">
                    {referrals.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-4 space-y-1.5">
              {[
                { label: 'আজ', val: todayReferrals.length },
                { label: 'গতকাল', val: yesterdayReferrals.length },
                { label: 'বর্তমান মাস', val: monthReferrals.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md bg-[#FCF6E8] border border-[#F5E7C6] px-2 py-1 flex items-center justify-between text-[10.5px]"
                >
                  <span className="text-[#C88A2E] font-medium truncate">{stat.label}</span>
                  <span className="tabular-nums font-bold text-[#1E2430]">+{stat.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Controls */}
          <div className="flex items-center gap-2">
            <select
              value={inviteeFilter}
              onChange={(e) => setInviteeFilter(e.target.value as 'all' | 'qualified')}
              className="min-h-[36px] px-3 rounded-lg border border-[#3B82F6] bg-white text-xs font-medium text-[#1890FF] focus:outline-none"
            >
              <option value="all">সব</option>
              <option value="qualified">যোগ্য</option>
            </select>

            <button
              type="button"
              onClick={() => {
                if (inviteeStartDate === todayStr && inviteeEndDate === todayStr) {
                  setInviteeStartDate(null);
                  setInviteeEndDate(null);
                } else {
                  setInviteeStartDate(todayStr);
                  setInviteeEndDate(todayStr);
                }
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                inviteeStartDate === todayStr && inviteeEndDate === todayStr
                  ? 'bg-[#1890FF] text-white'
                  : 'bg-[#EEF5FF] text-[#1890FF] border border-[#3B82F6]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {inviteeStartDate === todayStr && inviteeEndDate === todayStr ? 'আজ' : 'সব'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openCalendarModal('invitees')}
              className="ml-auto min-h-[36px] px-3 rounded-lg border border-[#3B82F6] bg-white text-xs font-medium text-[#1890FF] flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {inviteeStartDate
                  ? `${formatMmDd(inviteeStartDate)}-${formatMmDd(inviteeEndDate || inviteeStartDate)}`
                  : 'সব তারিখ'}
              </span>
            </button>
          </div>

          {/* List or Empty State */}
          {filteredInvitees.length === 0 ? (
            <EmptyInboxSvg />
          ) : (
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
              {filteredInvitees.map((r) => (
                <div
                  key={r.id}
                  className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white"
                >
                  <div>
                    <p className="font-semibold text-[#1E2430]">{r.referredUsername}</p>
                    <p className="text-[10.5px] text-gray-500">
                      নিবন্ধন: {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10.5px]">
                      যোগ্য
                    </span>
                    <p className="tabular-nums font-bold text-[#1890FF] mt-0.5">
                      +৳ {r.bonusCoins.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bengali Calendar Date Range Bottom Sheet */}
      {calendarTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 flex items-end justify-center"
          onClick={() => setCalendarTarget(null)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-t-2xl shadow-2xl overflow-hidden text-[#1E2430]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Range Preview & Clear Button */}
            <div className="relative px-4 py-3 border-b border-gray-100 flex items-center justify-center">
              <div className="tabular-nums text-[14px] font-semibold flex items-center gap-2">
                <span className="text-[#4A89FF]">
                  {tempStartDate ? formatMmDd(tempStartDate) : 'সব তারিখ'}
                </span>
                {tempStartDate && (
                  <>
                    <span className="text-gray-400">-</span>
                    <span className="text-[#6B7280]">
                      {formatMmDd(tempEndDate || tempStartDate)}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setTempStartDate(null);
                  setTempEndDate(null);
                }}
                className="absolute right-4 text-[13px] font-medium text-[#4A89FF] hover:text-[#2563EB] cursor-pointer"
              >
                স্পষ্ট
              </button>
            </div>

            {/* Month Switcher */}
            <div className="px-5 pt-3 pb-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="আগের মাস"
                onClick={() =>
                  setCalendarViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="w-8 h-8 flex items-center justify-center rounded-full text-[#374151] hover:bg-gray-100 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <p className="text-[15px] font-bold text-[#1F2937] tabular-nums">
                {BN_MONTHS[calendarViewMonth.getMonth()]} {calendarViewMonth.getFullYear()}
              </p>

              <button
                type="button"
                aria-label="পরের মাস"
                onClick={() =>
                  setCalendarViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="w-8 h-8 flex items-center justify-center rounded-full text-[#9CA3AF] hover:bg-gray-100 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="px-3 grid grid-cols-7 text-center text-[11.5px] font-medium text-[#9CA3AF] py-1.5">
              {BN_WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            {/* 6-Week Calendar Grid */}
            <div className="px-3 pb-3 grid grid-cols-7 gap-y-1 text-center">
              {calendarCells.map((cell) => {
                const start = tempStartDate;
                const end = tempEndDate || tempStartDate;
                const isStart = Boolean(start && cell.iso === start);
                const isEnd = Boolean(end && cell.iso === end);
                const isInRange = Boolean(start && end && cell.iso > start && cell.iso < end);
                const isDisabled = cell.isFuture;

                return (
                  <div
                    key={cell.iso}
                    className={`flex items-center justify-center h-10 ${
                      isInRange ? 'bg-[#EBF3FF]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleCalendarDayClick(cell.iso)}
                      className={`w-10 h-10 rounded-lg text-[13.5px] tabular-nums font-medium transition-colors flex items-center justify-center ${
                        isStart || isEnd
                          ? 'bg-[#4A89FF] text-white font-semibold shadow-xs cursor-pointer'
                          : isInRange
                            ? 'text-[#2563EB] font-semibold cursor-pointer'
                            : !cell.inMonth || isDisabled
                              ? 'text-[#C5CAD3] cursor-default'
                              : 'text-[#1F2937] hover:bg-gray-100 cursor-pointer'
                      }`}
                    >
                      {cell.dayNum}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Bottom Confirm Button */}
            <button
              type="button"
              onClick={handleConfirmCalendar}
              className="w-full py-3.5 bg-[#4A89FF] hover:bg-[#3B7BEE] text-white text-[15px] font-semibold cursor-pointer transition-colors"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}
      {/* Level Rules Modal */}
      {rulesModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setRulesModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden text-[#1E2430]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B2836] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-sans text-sm font-bold">আমন্ত্রণ স্তরের নিয়মাবলী</h3>
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="text-xs px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs text-[#374151] leading-relaxed">
              <div className="rounded-xl bg-[#ECFDF5] border border-emerald-200 p-2.5 text-[#065F46]">
                <p className="font-bold">রেফার কমিশন: প্রতি সফল রেফারে ৳ ৩০৮ টাকা!</p>
                <p className="mt-0.5">
                  রেফারকৃত সদস্য <strong>৳ ৩০০ ডিপোজিট</strong> ও{' '}
                  <strong>৳ ২,০০০ টার্নওভার (বাজি)</strong> সম্পন্ন করলে{' '}
                  <strong>২৪ ঘণ্টার মধ্যে</strong> আপনার অ্যাকাউন্টে ৳ ৩০৮ যোগ হবে।
                </p>
              </div>
              <p>
                ১. প্রতি মাসে আপনার আমন্ত্রিত যোগ্য সদস্য, জমার পরিমাণ এবং বৈধ বাজির ওপর ভিত্তি করে
                আপনার <strong>Level</strong> নির্ধারিত হয়।
              </p>
              <p>
                ২. উচ্চতর লেভেলে পৌঁছালে আমন্ত্রণ বোনাস, ডিপোজিট কমিশন (০.৩% – ১.২%) এবং বেটিং
                কমিশন (০.৫% – ১.৫%) বৃদ্ধি পায়।
              </p>
              <p>
                ৩. অর্জিত পুরস্কার ও কমিশন স্বয়ংক্রিয়ভাবে আপনার অ্যাকাউন্ট ওয়ালেটে যোগ হয়।
              </p>
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="w-full mt-2 py-2.5 rounded-xl bg-[#4A89FF] hover:bg-[#3B7BEE] text-white font-semibold text-xs cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
