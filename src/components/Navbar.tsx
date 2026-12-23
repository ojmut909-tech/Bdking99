import { Gift, Headset, Home, Menu, ShieldCheck, User, Users, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { NavPage } from '../types';

const NAV_ITEMS: { id: NavPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'casino', label: 'Casino' },
  { id: 'sports', label: 'Sports' },
  { id: 'deposit', label: 'Deposit' },
  { id: 'withdraw', label: 'Withdraw' },
  { id: 'refer', label: 'Refer' },
  { id: 'profile', label: 'Profile' },
];

export function Navbar() {
  const { user, activePage, setActivePage, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract) */}
      <header
        className={`${
          activePage === 'home' ||
          activePage === 'casino' ||
          activePage === 'profile' ||
          activePage === 'withdraw' ||
          activePage === 'refer' ||
          activePage === 'deposit'
            ? 'hidden lg:block'
            : 'block'
        } sticky top-0 z-40 h-14 md:h-16 bg-[#070A09]/92 backdrop-blur-md border-b border-emerald-900/40`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-lg md:text-xl font-bold tracking-wider text-gold-metallic whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded cursor-pointer"
          >
            BDKING99
          </button>

          {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded ${
                    isActive
                      ? 'text-[#F3D37A]'
                      : 'text-[#B9C4BE] hover:text-[#F5F2EA]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#D4AF37] rounded-full" />
                  )}
                </button>
              );
            })}
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activePage === 'admin'
                    ? 'text-[#F3D37A]'
                    : 'text-emerald-300 hover:text-[#F5F2EA]'
                }`}
              >
                Admin
                {activePage === 'admin' && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#D4AF37] rounded-full" />
                )}
              </button>
            )}
          </nav>

          {/* Zone 3: Single Primary Action Cluster */}
          <div className="flex items-center gap-2.5 shrink-0">

            {!user ? (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-xs md:text-sm hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A]"
              >
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="hidden sm:flex min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0E4D39]/60 border border-emerald-700/50 hover:bg-[#0E4D39] text-[#F5F2EA] text-xs md:text-sm font-medium items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-[#D4AF37]" />
                <span className="max-w-[110px] truncate">{user.username}</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Open Navigation Menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-emerald-900/60 bg-[#0D1411] text-[#F5F2EA] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Down Drawer for All Pages + Admin */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-14 z-50 bg-[#0A110E] border-b border-emerald-900/60 px-4 py-4 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`min-h-[44px] px-4 py-2.5 rounded-lg text-left text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0E4D39] text-[#F6DC8C] border border-[#D4AF37]/40'
                      : 'bg-[#0F1915] text-[#C6D1CB] border border-emerald-950 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('support')}
              className={`min-h-[44px] px-4 py-2.5 rounded-lg text-left text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                activePage === 'support'
                  ? 'bg-[#0E4D39] text-[#F6DC8C] border border-[#D4AF37]/40'
                  : 'bg-[#0F1915] text-[#C6D1CB] border border-emerald-950 hover:text-white'
              }`}
            >
              <Headset className="w-4 h-4 shrink-0" />
              <span>Support (সাপোর্ট)</span>
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`min-h-[44px] px-4 py-2.5 rounded-lg text-left text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  activePage === 'admin'
                    ? 'bg-[#0E4D39] text-[#F6DC8C] border border-[#D4AF37]/40'
                    : 'bg-[#0F1915] text-emerald-300 border border-emerald-950'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </button>
            )}
          </div>
          {!user && (
            <div className="mt-3 pt-3 border-t border-emerald-900/40 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('login');
                }}
                className="flex-1 min-h-[44px] rounded-lg bg-[#121D18] border border-emerald-800/60 text-sm font-medium text-[#F5F2EA]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('register');
                }}
                className="flex-1 min-h-[44px] rounded-lg bg-gold-metallic text-[#070A09] text-sm font-semibold"
              >
                Register Account
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mobile Thumb-Zone Bottom Tab Bar (hidden inside games) */}
      {activePage !== 'casino' && (
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-[#071F26] border-t border-[#153E49]/70 rounded-t-2xl shadow-[0_-6px_24px_rgba(0,0,0,0.5)] grid grid-cols-5 items-end pb-1.5"
      >
        {/* 1. হোম */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className={`h-full flex flex-col items-center justify-end gap-0.5 cursor-pointer transition-all ${
            activePage === 'home' ? 'text-[#B9E635]' : 'text-[#D8E3E7]'
          }`}
        >
          <Home
            className={`w-[22px] h-[22px] ${
              activePage === 'home'
                ? 'fill-[#B9E635] text-[#B9E635] drop-shadow-[0_0_8px_rgba(185,230,53,0.65)]'
                : ''
            }`}
          />
          <span className="text-[11px] font-medium tracking-tight">হোম</span>
        </button>

        {/* 2. প্রমোশন */}
        <button
          type="button"
          onClick={() => handleNav('promotions')}
          className={`h-full flex flex-col items-center justify-end gap-0.5 cursor-pointer transition-all ${
            activePage === 'promotions' ? 'text-[#B9E635]' : 'text-[#D8E3E7]'
          }`}
        >
          <Gift
            className={`w-[22px] h-[22px] ${
              activePage === 'promotions'
                ? 'text-[#B9E635] drop-shadow-[0_0_8px_rgba(185,230,53,0.65)]'
                : ''
            }`}
          />
          <span className="text-[11px] font-medium tracking-tight">প্রমোশন</span>
        </button>

        {/* 3. আমন্ত্রণ (Center Elevated Glowing Green Circle) */}
        <button
          type="button"
          onClick={() => handleNav('refer')}
          className={`relative flex flex-col items-center justify-end gap-0.5 cursor-pointer transition-all ${
            activePage === 'refer' ? 'text-[#B9E635]' : 'text-[#D8E3E7]'
          }`}
        >
          <span className="w-12 h-12 -mt-6 rounded-full bg-gradient-to-b from-[#1AD473] to-[#0DA855] flex items-center justify-center shadow-[0_0_18px_rgba(22,209,110,0.6)] border-[3px] border-[#061A20]">
            <Users className="w-6 h-6 text-white" />
          </span>
          <span className="text-[11px] font-medium tracking-tight">আমন্ত্রণ</span>
        </button>

        {/* 4. সাপোর্ট */}
        <button
          type="button"
          onClick={() => handleNav('support')}
          className={`h-full flex flex-col items-center justify-end gap-0.5 cursor-pointer transition-all ${
            activePage === 'support' ? 'text-[#B9E635]' : 'text-[#D8E3E7]'
          }`}
        >
          <Headset
            className={`w-[22px] h-[22px] ${
              activePage === 'support'
                ? 'text-[#B9E635] drop-shadow-[0_0_8px_rgba(185,230,53,0.65)]'
                : ''
            }`}
          />
          <span className="text-[11px] font-medium tracking-tight">সাপোর্ট</span>
        </button>

        {/* 5. সদস্য */}
        <button
          type="button"
          onClick={() => handleNav('profile')}
          className={`h-full flex flex-col items-center justify-end gap-0.5 cursor-pointer transition-all ${
            activePage === 'profile' || activePage === 'withdraw' || activePage === 'admin'
              ? 'text-[#B9E635]'
              : 'text-[#D8E3E7]'
          }`}
        >
          <User
            className={`w-[22px] h-[22px] ${
              activePage === 'profile' || activePage === 'withdraw' || activePage === 'admin'
                ? 'text-[#B9E635] drop-shadow-[0_0_8px_rgba(185,230,53,0.65)]'
                : ''
            }`}
          />
          <span className="text-[11px] font-medium tracking-tight">সদস্য</span>
        </button>
      </nav>
      )}
    </>
  );
}
