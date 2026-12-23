import { useEffect, useRef, useState } from 'react';
import { AdminPage } from './components/AdminPage';
import { AuthGate } from './components/AuthGate';
import { AuthModal } from './components/AuthModal';
import { CasinoPage } from './components/CasinoPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DepositPage } from './components/DepositPage';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ProfilePage } from './components/ProfilePage';
import { PromotionsPage } from './components/PromotionsPage';
import { ReferPage } from './components/ReferPage';
import { SportsPage } from './components/SportsPage';
import { SupportPage } from './components/SupportPage';
import { WithdrawPage } from './components/WithdrawPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { GameId } from './types';

function AppShell() {
  const { user, sessionRestoring, activePage, setActivePage } = useAuth();
  const [selectedGame, setSelectedGame] = useState<GameId>('aviator');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('aviator');
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currentId = user?.id || null;
    if (currentId && currentId !== lastUserIdRef.current) {
      if (user?.role === 'admin') {
        setActivePage('admin');
      } else {
        setActivePage('home');
      }
    }
    lastUserIdRef.current = currentId;
  }, [user, setActivePage]);

  if (sessionRestoring && !user) {
    return (
      <div className="min-h-screen bg-[#070A09] text-[#F5F2EA] flex flex-col items-center justify-center gap-3">
        <span className="font-display text-2xl font-bold tracking-wider text-gold-metallic">
          BDKING99
        </span>
        <div className="w-6 h-6 rounded-full border-2 border-[#D4AF37]/30 border-t-[#D4AF37] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070A09] text-[#F5F2EA]">
      <Navbar />
      <main
        className={
          activePage === 'casino'
            ? 'flex-1 w-full max-w-7xl mx-auto p-0 lg:px-6 lg:py-6'
            : activePage === 'home' ||
                activePage === 'profile' ||
                activePage === 'withdraw' ||
                activePage === 'refer' ||
                activePage === 'deposit'
              ? 'flex-1 w-full max-w-7xl mx-auto p-0 lg:px-6 lg:py-6 pb-16 lg:pb-8'
              : 'flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10 pb-20 lg:pb-10'
        }
      >
        {activePage === 'home' && (
          <HomePage
            onSelectGame={(engineId, catalogId) => {
              setSelectedGame(engineId);
              if (catalogId) setSelectedCatalogId(catalogId);
            }}
          />
        )}
        {activePage === 'promotions' && <PromotionsPage />}
        {activePage === 'casino' && (
          <CasinoPage
            selectedGame={selectedGame}
            selectedCatalogId={selectedCatalogId}
            onSelectGame={(engineId, catalogId) => {
              setSelectedGame(engineId);
              if (catalogId) setSelectedCatalogId(catalogId);
            }}
          />
        )}
        {activePage === 'sports' && <SportsPage />}
        {activePage === 'deposit' && <DepositPage />}
        {activePage === 'withdraw' && <WithdrawPage />}
        {activePage === 'refer' && <ReferPage />}
        {activePage === 'support' && <SupportPage />}
        {activePage === 'profile' && <ProfilePage />}
        {activePage === 'admin' && <AdminPage />}
      </main>
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
