import {
  Calendar,
  Check,
  ChevronLeft,
  ClipboardList,
  Copy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { DemoTransaction } from '../types';

type TimeTab = 'today' | 'yesterday' | '7d' | '30d' | 'all';
type StatusFilter = 'all' | 'approved' | 'pending' | 'rejected';
type DepositTypeFilter = 'all' | 'Bkash' | 'Nagad' | 'Telegram' | 'Bonus';

interface TransactionRecordViewProps {
  mode: 'deposit' | 'withdraw';
  onBack: () => void;
}

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'সব',
  approved: 'অনুমোদিত',
  pending: 'অপেক্ষমান',
  rejected: 'বাতিল',
};

const DEPOSIT_TYPE_LABELS: Record<DepositTypeFilter, string> = {
  all: 'প্রকার',
  Bkash: 'Bkash',
  Nagad: 'Nagad',
  Telegram: 'টেলিগ্রাম বোনাস',
  Bonus: 'বোনাস / রিফিল',
};

function formatMMDD(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function EmptyInboxIllustration() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 select-none">
      <svg
        viewBox="0 0 220 175"
        className="w-48 h-40 text-[#0B94E6]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Sparkles & Dots */}
        <path
          d="M90 12 L92 17 L97 19 L92 21 L90 26 L88 21 L83 19 L88 17 Z"
          fill="#0B94E6"
        />
        <circle cx="67" cy="34" r="3" fill="#0B94E6" />
        <circle cx="145" cy="35" r="3" fill="#0B94E6" />
        <path
          d="M46 66 L48 70 L52 72 L48 74 L46 78 L44 74 L40 72 L44 70 Z"
          fill="#0B94E6"
        />
        <path
          d="M190 54 L191.5 57.5 L195 59 L191.5 60.5 L190 64 L188.5 60.5 L185 59 L188.5 57.5 Z"
          fill="#0B94E6"
        />
        <circle cx="48" cy="88" r="3.5" fill="#0B94E6" />
        <path
          d="M28 79 L29.2 81.5 L31.7 82.7 L29.2 83.9 L28 86.4 L26.8 83.9 L24.3 82.7 L26.8 81.5 Z"
          fill="#0B94E6"
        />
        <circle cx="183" cy="76" r="2.2" fill="#0B94E6" />

        {/* Dashed flight path */}
        <path
          d="M97 113 C112 96 128 82 117 70 C107 60 95 72 103 82 C110 91 129 82 138 68"
          stroke="#0B94E6"
          strokeWidth="2.2"
          strokeDasharray="5 5"
          strokeLinecap="round"
        />

        {/* Paper plane */}
        <path
          d="M135 55 L168 39 L154 71 L147 59 Z"
          fill="#0B94E6"
        />
        <path
          d="M147 59 L168 39 L144 57 Z"
          fill="#8FD3FA"
        />

        {/* Inbox Tray */}
        <path
          d="M84 99 H138 C142 99 146 102 147 106 L154 128 V151 C154 155 150.5 158 146.5 158 H75.5 C71.5 158 68 155 68 151 V128 L75 106 C76 102 80 99 84 99 Z"
          stroke="#0B94E6"
          strokeWidth="2.6"
          strokeLinejoin="round"
          fill="#FFFFFF"
        />
        <path
          d="M68 128 H92 C92 137.5 100.5 144 111 144 C121.5 144 130 137.5 130 128 H154"
          stroke="#0B94E6"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M81 107 H141"
          stroke="#0B94E6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M78 128 L83 114 H139 L144 128"
          stroke="#0B94E6"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.55"
        />
      </svg>

      <p className="mt-1 text-[21px] font-medium text-[#0B94E6] tracking-normal">
        কোন ডেটা নেই
      </p>
    </div>
  );
}

function getTxOrderNumber(tx: DemoTransaction, mode: 'deposit' | 'withdraw'): string {
  const prefix = mode === 'deposit' ? 'DEP' : 'WDR';
  return `${prefix}${tx.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}`;
}

export function TransactionRecordView({ mode, onBack }: TransactionRecordViewProps) {
  const { transactions, setActivePage } = useAuth();
  const isDeposit = mode === 'deposit';

  const [timeTab, setTimeTab] = useState<TimeTab>('today');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<DepositTypeFilter>('all');
  const [statusOpen, setStatusOpen] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const dateRangeLabel = useMemo(() => {
    const now = new Date();
    if (timeTab === 'today') {
      const md = formatMMDD(now);
      return `${md}- ${md}`;
    }
    if (timeTab === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const md = formatMMDD(y);
      return `${md}- ${md}`;
    }
    if (timeTab === '7d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return `${formatMMDD(start)}- ${formatMMDD(now)}`;
    }
    if (timeTab === '30d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return `${formatMMDD(start)}- ${formatMMDD(now)}`;
    }
    return 'সব তারিখ';
  }, [timeTab]);

  const filteredRecords = useMemo(() => {
    const targetType = isDeposit ? 'deposit_demo' : 'withdraw_demo';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;

    return transactions.filter((tx) => {
      if (tx.type !== targetType) return false;
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;

      if (isDeposit && typeFilter !== 'all') {
        const hay = `${tx.channel} ${tx.coinPackage}`.toLowerCase();
        if (typeFilter === 'Bkash' && !hay.includes('bkash')) return false;
        if (typeFilter === 'Nagad' && !hay.includes('nagad')) return false;
        if (typeFilter === 'Telegram' && !hay.includes('telegram')) return false;
        if (typeFilter === 'Bonus' && !hay.includes('refill') && !hay.includes('bonus')) {
          return false;
        }
      }

      const ts = new Date(tx.createdAt).getTime();
      if (timeTab === 'today' && (ts < startOfToday || ts > endOfToday)) return false;
      if (
        timeTab === 'yesterday' &&
        (ts < startOfToday - 86400000 || ts >= startOfToday)
      ) {
        return false;
      }
      if (timeTab === '7d' && ts < startOfToday - 6 * 86400000) return false;
      if (timeTab === '30d' && ts < startOfToday - 29 * 86400000) return false;

      return true;
    });
  }, [transactions, isDeposit, statusFilter, typeFilter, timeTab]);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-white text-[#1E2430] flex flex-col">
      {/* Top Dark Maroon Header Bar matching Screenshots */}
      <header className="bg-[#4E0306] text-white h-[54px] px-3 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="ফিরে যান"
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>

        <h1 className="font-sans text-[16px] font-semibold tracking-normal text-center">
          {isDeposit ? 'জমা রেকর্ড' : 'উত্তোলন রেকর্ড'}
        </h1>

        <button
          type="button"
          onClick={() => setActivePage(isDeposit ? 'deposit' : 'withdraw')}
          aria-label={isDeposit ? 'নতুন জমা দিন' : 'নতুন উত্তোলন করুন'}
          title={isDeposit ? 'নতুন জমা দিন' : 'নতুন উত্তোলন করুন'}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0 relative"
        >
          <ClipboardList className="w-5 h-5 text-white" />
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[#4E0306] border border-white text-white flex items-center justify-center text-[8px] font-extrabold leading-none"
          >
            {isDeposit ? '↓' : '↑'}
          </span>
        </button>
      </header>

      {/* White 3-Tab Bar: আজ | গতকাল | 7 দিন */}
      <nav className="bg-white border-b border-gray-200 grid grid-cols-3 shrink-0">
        {(
          [
            { id: 'today', label: 'আজ' },
            { id: 'yesterday', label: 'গতকাল' },
            { id: '7d', label: '7 দিন' },
          ] as { id: TimeTab; label: string }[]
        ).map((tab) => {
          const active = timeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTimeTab(tab.id);
                setDateOpen(false);
              }}
              className={`relative py-3 text-[15px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#0B94E6] font-semibold' : 'text-[#22262A] hover:text-[#0B94E6]'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0B94E6]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Light Gray Filter Pill Row */}
      <div className="bg-[#EEF0F3] border-b border-gray-200 px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 relative">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Status Dropdown Pill: সব */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setStatusOpen((prev) => !prev);
                setTypeOpen(false);
                setDateOpen(false);
              }}
              className="h-[34px] min-w-[60px] px-3 rounded-md border border-[#0B94E6] bg-white text-[#0B94E6] text-[13px] font-medium inline-flex items-center justify-center cursor-pointer"
            >
              {STATUS_LABELS[statusFilter]}
            </button>

            {statusOpen && (
              <div className="absolute left-0 top-[38px] z-30 w-36 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                {(['all', 'approved', 'pending', 'rejected'] as StatusFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(key);
                      setStatusOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                      statusFilter === key
                        ? 'text-[#0B94E6] font-bold bg-[#F0F7FF]'
                        : 'text-[#22262A]'
                    }`}
                  >
                    {STATUS_LABELS[key]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Deposit Type Dropdown Pill: প্রকার (only on Deposit Record, matching screenshot) */}
          {isDeposit && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setTypeOpen((prev) => !prev);
                  setStatusOpen(false);
                  setDateOpen(false);
                }}
                className="h-[34px] min-w-[68px] px-3 rounded-md border border-[#0B94E6] bg-white text-[#0B94E6] text-[13px] font-medium inline-flex items-center justify-center cursor-pointer"
              >
                {DEPOSIT_TYPE_LABELS[typeFilter]}
              </button>

              {typeOpen && (
                <div className="absolute left-0 top-[38px] z-30 w-40 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                  {(['all', 'Bkash', 'Nagad', 'Telegram', 'Bonus'] as DepositTypeFilter[]).map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setTypeFilter(key);
                          setTypeOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                          typeFilter === key
                            ? 'text-[#0B94E6] font-bold bg-[#F0F7FF]'
                            : 'text-[#22262A]'
                        }`}
                      >
                        {key === 'all' ? 'সব প্রকার' : DEPOSIT_TYPE_LABELS[key]}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* For Withdraw Record, Date pill sits next to সব just like Screenshot 3 */}
          {!isDeposit && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDateOpen((prev) => !prev);
                  setStatusOpen(false);
                  setTypeOpen(false);
                }}
                className="h-[34px] px-3 rounded-md border border-[#0B94E6] bg-white text-[#0B94E6] text-[13px] font-medium inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>{dateRangeLabel}</span>
              </button>

              {dateOpen && (
                <div className="absolute left-0 top-[38px] z-30 w-36 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                  {(
                    [
                      { id: 'today', label: 'আজ' },
                      { id: 'yesterday', label: 'গতকাল' },
                      { id: '7d', label: 'গত ৭ দিন' },
                      { id: '30d', label: 'গত ৩০ দিন' },
                      { id: 'all', label: 'সব সময়' },
                    ] as { id: TimeTab; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTimeTab(opt.id);
                        setDateOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                        timeTab === opt.id
                          ? 'text-[#0B94E6] font-bold bg-[#F0F7FF]'
                          : 'text-[#22262A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* For Deposit Record, Date pill aligns right just like Screenshot 1 */}
        {isDeposit && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setDateOpen((prev) => !prev);
                setStatusOpen(false);
                setTypeOpen(false);
              }}
              className="h-[34px] px-3 rounded-md border border-[#0B94E6] bg-white text-[#0B94E6] text-[13px] font-medium inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>{dateRangeLabel}</span>
            </button>

            {dateOpen && (
              <div className="absolute right-0 top-[38px] z-30 w-36 rounded-lg bg-white border border-gray-200 shadow-xl py-1 text-xs">
                {(
                  [
                    { id: 'today', label: 'আজ' },
                    { id: 'yesterday', label: 'গতকাল' },
                    { id: '7d', label: 'গত ৭ দিন' },
                    { id: '30d', label: 'গত ৩০ দিন' },
                    { id: 'all', label: 'সব সময়' },
                  ] as { id: TimeTab; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTimeTab(opt.id);
                      setDateOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-[#F0F7FF] cursor-pointer ${
                      timeTab === opt.id
                        ? 'text-[#0B94E6] font-bold bg-[#F0F7FF]'
                        : 'text-[#22262A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content List or Exact Empty State Illustration */}
      <div
        className="flex-1 overflow-y-auto bg-white"
        onClick={() => {
          if (statusOpen) setStatusOpen(false);
          if (typeOpen) setTypeOpen(false);
          if (dateOpen) setDateOpen(false);
        }}
      >
        {filteredRecords.length === 0 ? (
          <EmptyInboxIllustration />
        ) : (
          <div className="divide-y divide-gray-200 bg-[#F5F6F8]">
            {filteredRecords.map((tx) => {
              const orderNo = getTxOrderNumber(tx, mode);
              const isCopied = copiedId === tx.id;
              return (
                <article key={tx.id} className="bg-white mb-2 shadow-2xs">
                  <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-gray-100">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          tx.status === 'approved'
                            ? 'bg-emerald-500'
                            : tx.status === 'rejected'
                              ? 'bg-red-500'
                              : 'bg-amber-500'
                        }`}
                      />
                      <p className="text-[14px] font-semibold text-[#111827] truncate">
                        {tx.channel}
                      </p>
                    </div>
                    <span className="text-[12px] font-mono-tabular text-[#4B5563] shrink-0">
                      {formatDateTime(tx.createdAt)}
                    </span>
                  </div>

                  <div className="bg-[#F7F8FA] px-4 py-3 space-y-2 text-[13px] text-[#22262A]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#4B5563] truncate">{tx.coinPackage}</span>
                      <span
                        className={`font-bold tabular-nums text-[15px] shrink-0 ${
                          isDeposit ? 'text-emerald-600' : 'text-[#EF1C24]'
                        }`}
                      >
                        {isDeposit ? '+' : '-'}৳ {tx.amount.toLocaleString()}.00
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[#6B7280] text-xs">অর্ডার:</span>
                        <span className="font-mono-tabular text-xs text-[#111827] truncate">
                          {orderNo}
                        </span>
                        <button
                          type="button"
                          aria-label="অর্ডার নম্বর কপি করুন"
                          onClick={() => void handleCopy(orderNo, tx.id)}
                          className="text-[#4B5563] hover:text-[#0B94E6] cursor-pointer shrink-0"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          tx.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : tx.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {STATUS_LABELS[tx.status]}
                      </span>
                    </div>

                    {tx.note && (
                      <p className="text-[11.5px] text-[#4B5563] break-all pt-0.5">
                        {tx.note}
                      </p>
                    )}

                    {tx.adminNote && (
                      <p className="text-[11.5px] text-[#0B94E6] break-all">
                        অ্যাডমিন নোট: {tx.adminNote}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
