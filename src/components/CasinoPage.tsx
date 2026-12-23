import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { GAME_CATALOG } from '../data/gameCatalog';
import type { GameId } from '../types';
import { AviatorGame } from './games/AviatorGame';
import { CardMatchGame } from './games/CardMatchGame';
import { DiceGame } from './games/DiceGame';
import { DragonTigerGame } from './games/DragonTigerGame';
import { FortuneGemsGame } from './games/FortuneGemsGame';
import { LuckyNumberGame } from './games/LuckyNumberGame';
import { LuckyWheelGame } from './games/LuckyWheelGame';
import { MegaFishingGame } from './games/MegaFishingGame';
import { MinesGame } from './games/MinesGame';
import { MoneyComingGame } from './games/MoneyComingGame';
import { PlinkoGame } from './games/PlinkoGame';
import { SlotMachineGame } from './games/SlotMachineGame';
import { SuperAceGame } from './games/SuperAceGame';
import { ThemedVideoSlotGame } from './games/ThemedVideoSlotGame';

interface CasinoPageProps {
  selectedGame: GameId;
  selectedCatalogId?: string;
  onSelectGame: (id: GameId, catalogId?: string) => void;
}

export function CasinoPage({ selectedGame, selectedCatalogId }: CasinoPageProps) {
  const { user, wallet, games, soundEnabled, setSoundEnabled, setActivePage } = useAuth();

  const activeConfig = games.find((g) => g.id === selectedGame);
  const activeCatalogItem = useMemo(() => {
    if (selectedCatalogId) {
      const exact = GAME_CATALOG.find((g) => g.id === selectedCatalogId);
      if (exact && exact.engine === selectedGame) return exact;
    }
    return GAME_CATALOG.find((g) => g.engine === selectedGame);
  }, [selectedCatalogId, selectedGame]);

  const variantTitle = activeCatalogItem?.title;
  const providerBadge = activeCatalogItem?.provider;
  const themeKey = activeCatalogItem?.themeKey;

  if (selectedGame === 'aviator') {
    return (
      <AviatorGame
        config={activeConfig}
        variantTitle={variantTitle}
        themeKey={themeKey}
        onBack={() => setActivePage('home')}
      />
    );
  }

  if (selectedGame === 'super_ace' && themeKey !== 'mahjong') {
    return (
      <SuperAceGame
        config={activeConfig}
        variantTitle={variantTitle}
        providerBadge={providerBadge}
        themeKey={themeKey}
        onBack={() => setActivePage('home')}
      />
    );
  }

  return (
    <div className="space-y-3 px-2.5 pt-2.5 pb-4 sm:px-0 sm:pt-0">
      {/* Minimal Clean Top Bar for Other Games */}
      <div className="flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={() => setActivePage('home')}
          className="min-h-[38px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/50 text-xs font-semibold text-[#F5F2EA] hover:border-[#D4AF37] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
          <span>{variantTitle || 'গেম'}</span>
        </button>

        <div className="flex items-center gap-2">
          {user && wallet && (
            <div className="min-h-[38px] px-3 rounded-lg bg-[#0E4D39]/55 border border-[#D4AF37]/40 flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#F6DC8C]">
              <span>৳{wallet.balance.toLocaleString()}</span>
            </div>
          )}

          <button
            type="button"
            aria-label="সাউন্ড"
            onClick={() => setSoundEnabled((s) => !s)}
            className="min-h-[38px] min-w-[38px] rounded-lg bg-[#0D1411] border border-emerald-900/50 text-[#C4D0C9] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#D4AF37]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#7E9087]" />
            )}
          </button>
        </div>
      </div>

      {/* Active Playable Game Canvas */}
      <div>
        {selectedGame === 'super_ace' && (
          <SuperAceGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'video_slot' && (
          <ThemedVideoSlotGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'dragon_tiger' && (
          <DragonTigerGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'plinko' && (
          <PlinkoGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'money_coming' && (
          <MoneyComingGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'fortune_gems' && (
          <FortuneGemsGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'mega_fishing' && (
          <MegaFishingGame
            config={activeConfig}
            variantTitle={variantTitle}
            providerBadge={providerBadge}
            themeKey={themeKey}
          />
        )}
        {selectedGame === 'slots' && (
          <SlotMachineGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'wheel' && (
          <LuckyWheelGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'dice' && (
          <DiceGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'cards' && (
          <CardMatchGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'lucky_number' && (
          <LuckyNumberGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
        {selectedGame === 'mines' && (
          <MinesGame config={activeConfig} variantTitle={variantTitle} providerBadge={providerBadge} />
        )}
      </div>
    </div>
  );
}
