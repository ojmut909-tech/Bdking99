import { Calendar, Check, ChevronDown, ChevronLeft, Copy, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { GameHistoryEntry, GameId, SportsPrediction } from '../types';

type BetCategoryTab = 'slots' | 'fishing' | 'live' | 'poker' | 'sports';
type StatusFilter = 'all' | 'win' | 'loss' | 'pending';
type DatePreset = 'all' | 'today' | '7d' | '30d';

interface BetHistoryViewProps {
  onBack: () => void;
}

interface UnifiedBetRow {
  id: string;
  orderNumber: string;
  category: BetCategoryTab;
  gameName: string;
  username: string;
  upline: string;
  betAmount: number;
  validBet: number;
  payout: number;
  netResult: number;
  status: 'win' | 'loss' | 'pending';
  createdAt: string;
  detailText: string;
}

const CATEGORY_TABS: { id: BetCategoryTab; label: string }[] = [
  { id: 'slots', label: 'স্লট' },
  { id: 'fishing', label: 'মাছ' },
  { id: 'live', label: 'লাইভ' },
  { id: 'poker', label: 'পোকার' },
  { id: 'sports', label: 'খেলাধুলা' },
];

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'সব',
  win: 'জয়',
  loss: 'হার',
  pending: 'অপেক্ষমান',
};

function mapGameIdToTab(gameId: GameId): BetCategoryTab {
  if (gameId === 'mega_fishing') return 'fishing';
  if (gameId === 'cards') return 'poker';
  if (gameId === 'dragon_tiger' || gameId === 'wheel') return 'live';
  return 'slots';
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatShortMMDD(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

function formatOrderNumber(entry: GameHistoryEntry | SportsPrediction, prefix: string): string {
  const clean = entry.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `${prefix}${clean}`;
}

export function BetHistoryView({ onBack }: BetHistoryViewProps) {
  const { user, gameHistory, predictions } = useAuth();

  const allRows = useMemo<UnifiedBetRow[]>(() => {
    const uplineLabel = user?.referredBy ? user.referredBy : '-';

    const gameRows: UnifiedBetRow[] = gameHistory.map((g) => ({
      id: g.id,
      orderNumber: formatOrderNumber(g, 'BDK'),
      category: mapGameIdToTab(g.gameId),
      gameName: g.gameName,
      username: g.username || user?.username || '-',
      upline: uplineLabel,
      betAmount: Number(g.betAmount || 0),
      validBet: Number(g.betAmount || 0),
      payout: Number(g.payout || 0),
      netResult: Number(g.netResult ?? g.payout - g.betAmount),
      status: g.payout > 0 ? 'win' : 'loss',
      createdAt: g.createdAt,
      detailText: g.outcomeSummary || '',
    }));

    const sportRows: UnifiedBetRow[] = predictions.map((p) => {
      const isPending = p.status === 'pending';
      const isWin = p.status === 'won';
      const payout = isPending ? 0 : Number(p.actualPayout || 0);
      const net = isPending ? 0 : payout - Number(p.stake || 0);
      return {
        id: p.id,
        orderNumber: formatOrderNumber(p, 'SPT'),
        category: 'sports',
        gameName: p.matchLabel,
        username: p.username || user?.username || '-',
        upline: uplineLabel,
        betAmount: Number(p.stake || 0),
        validBet: isPending ? 0 : Number(p.stake || 0),
        payout,
        netResult: net,
        status: isPending ? 'pending' : isWin ? 'win' : 'loss',
        createdAt: p.createdAt,
        detailText: `${p.pickLabel} (${p.odds.toFixed(2)}x)`,
      };
    });

    return [...gameRows, ...sportRows].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [gameHistory, predictions, user]);

  // Pick a tab that actually has rows on open so members immediately see their bets
  const initialTab = useMemo<BetCategoryTab>(() => {
    if (allRows.some((r) => r.category === 'slots')) return 'slots';
    const found = CATEGORY_TABS.find((t) => allRows.some((r) => r.category === t.id));
    return found ? found.id : 'slots';
  }, [allRows]);

  const [activeTab, setActiveTab] = useState<BetCategoryTab>(initialTab);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [statusOpen, setStatusOpen] = useState(false);
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateOpen, setDateOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [excludedModalOpen, setExcludedModalOpen] = useState(false);

  const dateRangeLabel = useMemo(() => {
    const now = new Date();
    if (datePreset === 'today') {
      const md = formatShortMMDD(now);
      return `${md} 00:00:00- ${md} 23:59:59`;
    }
    if (datePreset === '7d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return `${formatShortMMDD(start)} 00:00:00- ${formatShortMMDD(now)} 23:59:59`;
    }
    if (datePreset === '30d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return `${formatShortMMDD(start)} 00:00:00- ${formatShortMMDD(now)} 23:59:59`;
    }
    const md = formatShortMMDD(now);
    return `সব তারিখ (${md} পর্যন্ত)`;
  }, [datePreset]);

  const filteredRows = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const q = searchQuery.trim().toLowerCase();

    return allRows.filter((row) => {
      if (row.category !== activeTab) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;

      if (datePreset !== 'all') {
        const ts = new Date(row.createdAt).getTime();
        if (datePreset === 'today' && ts < startOfToday) return false;
        if (datePreset === '7d' && ts < startOfToday - 6 * 86400000) return false;
        if (datePreset === '30d' && ts < startOfToday - 29 * 86400000) return false;
      }

      if (q) {
        const matchGame = row.gameName.toLowerCase().includes(q);
        const matchOrder = row.orderNumber.toLowerCase().includes(q);
        const matchUser = row.username.toLowerCase().includes(q);
        if (!matchGame && !matchOrder && !matchUser) return false;
      }

      return true;
    });
  }, [allRows, activeTab, statusFilter, datePreset, searchQuery]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, row) => ({
        bet: acc.bet + row.betAmount,
        validBet: acc.validBet + row.validBet,
        win: acc.win + row.payout,
        net: acc.net + row.netResult,
      }),
      { bet: 0, validBet: 0, win: 0, net: 0 }
    );
  }, [filteredRows]);

  const handleCopyOrder = async (orderNumber: string, id: string) => {
    try {
      await navigator.clipboard.writeText(orderNumber);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#F5F6F8] text-[#1E2430] flex flex-col">
      {/* Top Dark Maroon Header Bar matching Screenshot 1 */}
      <header className="bg-[#4E0306] text-white h-[54px] px-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="ফিরে যান"
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>

        <h1 className="font-sans text-[16px] font-semibold tracking-normal text-center truncate">
          বাজির ইতিহাস
        </h1>

        <button
          type="button"
          onClick={() => setExcludedModalOpen(true)}
          className="px-3 py-1.5 rounded-full bg-[#0089F2] hover:bg-[#0077D4] text-white text-[10.5px] font-semibold leading-tight text-center transition-colors cursor-pointer shrink-0"
        >
          বর্জিত টার্নওভার
          <br />
          তালিকা
        </button>
      </header>

      {/* Category Tabs Bar: স্লট | মাছ | লাইভ | পোকার | খেলাধুলা */}
      <nav className="bg-white border-b border-gray-200 flex items-stretch overflow-x-auto no-scrollbar shrink-0">
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 min-w-[74px] py-3 px-2 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive ? 'text-[#0E8AE8] font-semibold' : 'text-[#22262A] hover:text-[#0E8AE8]'
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#1691F0]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Date Range + Status Dropdown + Search Bar */}
      <div className="bg-white border-b border-gray-200 px-2.5 py-2 shrink-0 relative">
        <div className="flex items-center gap-2">
          {/* Date Picker Pill */}
          <div className="relative flex-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                setDateOpen((prev) => !prev);
                setStatusOpen(false);
              }}
              className="w-full h-[36px] px-2.5 rounded-md border border-[#1691F0] bg-white text-[#1691F0] text-[12px] font-medium inline-flex items-center gap-1.5 truncate cursor-pointer"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span className="tabular-nums truncate">{dateRangeLabel}</span>
            </button>

            {dateOpen && (
              <div className="absolute left-0 top-[40px] z-30 w-44 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                {(
                  [
                    { id: 'all', label: 'সব সময়' },
                    { id: 'today', label: 'আজ' },
                    { id: '7d', label: 'গত ৭ দিন' },
                    { id: '30d', label: 'গত ৩০ দিন' },
                  ] as { id: DatePreset; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDatePreset(opt.id);
                      setDateOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                      datePreset === opt.id ? 'text-[#0E8AE8] font-bold bg-[#F0F7FF]' : 'text-[#22262A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status Dropdown Pill */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setStatusOpen((prev) => !prev);
                setDateOpen(false);
              }}
              className="h-[36px] px-3 rounded-md border border-[#1691F0] bg-white text-[#1691F0] text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{STATUS_LABELS[statusFilter]}</span>
            </button>

            {statusOpen && (
              <div className="absolute right-0 top-[40px] z-30 w-36 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                {(['all', 'win', 'loss', 'pending'] as StatusFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(key);
                      setStatusOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                      statusFilter === key ? 'text-[#0E8AE8] font-bold bg-[#F0F7FF]' : 'text-[#22262A]'
                    }`}
                  >
                    {STATUS_LABELS[key]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Icon */}
          <button
            type="button"
            aria-label="খুঁজুন"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="w-9 h-[36px] flex items-center justify-center text-[#1691F0] hover:bg-[#F0F7FF] rounded-md cursor-pointer shrink-0"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
        </div>

        {/* Inline Search Box */}
        {searchOpen && (
          <div className="mt-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="গেমের নাম বা অর্ডার নম্বর লিখুন..."
              className="w-full h-[38px] px-3 rounded-md border border-[#1691F0]/60 bg-[#F8FBFF] text-xs text-[#1E2430] focus:outline-none focus:border-[#0E8AE8]"
            />
          </div>
        )}
      </div>

      {/* Scrollable Bet List */}
      <div
        className="flex-1 overflow-y-auto divide-y divide-gray-200/70"
        onClick={() => {
          if (dateOpen) setDateOpen(false);
          if (statusOpen) setStatusOpen(false);
        }}
      >
        {filteredRows.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#4B5563]">
              এই বিভাগে এখনো কোনো বাজির রেকর্ড নেই
            </p>
            <p className="text-xs text-[#9CA3AF]">
              অন্য ক্যাটাগরি বা “সব সময়” নির্বাচন করে দেখুন।
            </p>
          </div>
        ) : (
          filteredRows.map((row) => {
            const isCopied = copiedId === row.id;
            const isWin = row.netResult > 0;
            const isLoss = row.netResult < 0;

            return (
              <article key={row.id} className="bg-white mb-2.5 shadow-2xs">
                {/* White Title Row: Blue Dot + Game Name | Timestamp */}
                <div className="px-4 py-3 flex items-center justify-between gap-2 bg-white border-b border-gray-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1691F0] shrink-0" />
                    <h2 className="text-[14.5px] font-semibold text-[#111827] truncate">
                      {row.gameName}
                    </h2>
                  </div>
                  <span className="text-[12.5px] font-mono-tabular text-[#2B303A] shrink-0">
                    {formatDateTime(row.createdAt)}
                  </span>
                </div>

                {/* Light Gray Detail Body matching Screenshot 1 */}
                <div className="bg-[#F7F8FA] px-5 py-3.5 space-y-2.5 text-[13.5px] text-[#22262A]">
                  <div className="flex items-center justify-between gap-2">
                    <p>
                      আপলাইন: <span className="text-[#4B5563]">{row.upline}</span>
                    </p>
                    <p className="text-[12px] text-[#4B5563] truncate">
                      সদস্য: <strong className="text-[#111827]">{row.username}</strong>
                    </p>
                  </div>

                  <div>
                    <p className="text-[#2B303A]">অর্ডার নম্বর:</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="font-mono-tabular text-[13.5px] text-[#111827] break-all">
                        {row.orderNumber}
                      </span>
                      <button
                        type="button"
                        aria-label="অর্ডার নম্বর কপি করুন"
                        onClick={() => void handleCopyOrder(row.orderNumber, row.id)}
                        className="text-[#111827] hover:text-[#1691F0] transition-colors cursor-pointer shrink-0"
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Bet Amount & Valid Bet */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <p className="tabular-nums">
                      বেট পরিমাণ: <span className="font-medium">{row.betAmount.toFixed(2)}</span>
                    </p>
                    <p className="tabular-nums">
                      বৈধ বেট: <span className="font-medium">{row.validBet.toFixed(2)}</span>
                    </p>
                  </div>

                  {/* Profit/Loss & Win Headings */}
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[#374151]">
                    <span>লাভ এবং লস</span>
                    <span>জয়</span>
                  </div>

                  {/* Profit/Loss & Win Values */}
                  <div className="flex items-center justify-between gap-2 text-[15px] font-bold tabular-nums -mt-1">
                    <span
                      className={
                        isWin
                          ? 'text-[#16A34A]'
                          : isLoss
                            ? 'text-[#EF1C24]'
                            : 'text-[#6B7280]'
                      }
                    >
                      {row.status === 'pending'
                        ? 'অপেক্ষমান'
                        : isWin
                          ? `+${row.netResult.toFixed(2)}`
                          : row.netResult.toFixed(2)}
                    </span>

                    <span className={row.payout > 0 ? 'text-[#16A34A]' : 'text-[#111827]'}>
                      {row.payout > 0 ? row.payout.toFixed(2) : '-'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Fixed Bottom 2x2 Summary Footer matching Screenshot 1 */}
      <footer className="bg-[#ECEEEF] border-t border-gray-300 px-5 py-2.5 shrink-0">
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px]">
          <div>
            <p className="text-[#22262A]">বেট পরিমাণ</p>
            <p className="tabular-nums font-bold text-[#65B300] text-[14px]">
              {totals.bet.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-[#22262A]">বৈধ বেট</p>
            <p className="tabular-nums font-bold text-[#65B300] text-[14px]">
              {totals.validBet.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-[#22262A]">জয়</p>
            <p className="tabular-nums font-bold text-[#65B300] text-[14px]">
              {totals.win.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-[#22262A]">লাভ এবং লস</p>
            <p
              className={`tabular-nums font-bold text-[14px] ${
                totals.net < 0 ? 'text-[#EF1C24]' : 'text-[#65B300]'
              }`}
            >
              {totals.net > 0 ? `+${totals.net.toFixed(2)}` : totals.net.toFixed(2)}
            </p>
          </div>
        </div>
      </footer>

      {/* Excluded Turnover Info Modal */}
      {excludedModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setExcludedModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#4E0306] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">বর্জিত টার্নওভার তালিকা</h3>
              <button
                type="button"
                onClick={() => setExcludedModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs text-[#374151] leading-relaxed">
              <p>বাতিল বা অপেক্ষমান (Pending) বাজিগুলো বৈধ টার্নওভারে গণনা করা হয় না।</p>
              <p>সফলভাবে সম্পন্ন হওয়া প্রতিটি গেম রাউন্ডের বাজির পরিমাণ বৈধ বেট হিসেবে হিসাব হয়।</p>
              <button
                type="button"
                onClick={() => setExcludedModalOpen(false)}
                className="w-full mt-2 py-2.5 rounded-xl bg-[#0089F2] text-white font-semibold text-xs cursor-pointer"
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
