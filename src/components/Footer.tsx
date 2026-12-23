import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { user, setActivePage, supabaseActive } = useAuth();

  return (
    <footer className="mt-16 border-t border-emerald-950 bg-[#050807] pb-20 lg:pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="font-display text-lg font-bold text-gold-metallic mb-1.5">BDKING99</p>
          <p className="text-xs text-[#8FA097] leading-relaxed">
            BDKING99 is a virtual coin casino and sports prediction simulation built strictly for
            entertainment. All virtual coin balances, deposits, withdrawals, game
            outcomes, and sports odds are simulated. No real-money gambling or cash prizes exist.
          </p>
          {supabaseActive && (
            <p className="text-xs text-emerald-400/80 mt-2">
              Supabase Row Level Security integration enabled.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#A9B7AF]">
          <button
            type="button"
            onClick={() => setActivePage('casino')}
            className="hover:text-[#F6DC8C] cursor-pointer"
          >
            Casino
          </button>
          <button
            type="button"
            onClick={() => setActivePage('sports')}
            className="hover:text-[#F6DC8C] cursor-pointer"
          >
            Sports
          </button>
          <button
            type="button"
            onClick={() => setActivePage('deposit')}
            className="hover:text-[#F6DC8C] cursor-pointer"
          >
            Deposit
          </button>
          <button
            type="button"
            onClick={() => setActivePage('withdraw')}
            className="hover:text-[#F6DC8C] cursor-pointer"
          >
            Withdraw
          </button>
          <button
            type="button"
            onClick={() => setActivePage('refer')}
            className="hover:text-[#F6DC8C] cursor-pointer"
          >
            Referrals
          </button>
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setActivePage('admin')}
              className="hover:text-[#F6DC8C] cursor-pointer"
            >
              Admin Console
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
