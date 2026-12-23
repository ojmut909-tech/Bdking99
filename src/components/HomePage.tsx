import { Flame, Star } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GAME_CATALOG } from '../data/gameCatalog';
import type { CatalogGame, GameId } from '../types';

interface HomePageProps {
  onSelectGame: (gameId: GameId, catalogId?: string) => void;
}

const HOME_GAME_IDS = new Set(['super-ace', 'aviator']);
const HOME_GAMES = GAME_CATALOG.filter((g) => HOME_GAME_IDS.has(g.id));

function GameTileArtwork({ game }: { game: CatalogGame }) {
  if (game.artType === 'super_ace') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <circle cx="60" cy="52" r="46" fill="#FDE047" opacity="0.22" />
        <path
          d="M22 52 L28 24 L48 40 L60 16 L72 40 L92 24 L98 52 Z"
          fill="#FACC15"
          stroke="#B45309"
          strokeWidth="2.5"
        />
        <rect x="26" y="52" width="68" height="10" rx="3" fill="#EAB308" />
        <rect
          x="44"
          y="54"
          width="32"
          height="40"
          rx="4"
          fill="#FFFBEB"
          stroke="#D97706"
          strokeWidth="2"
          transform="rotate(-8 60 74)"
        />
        <text x="58" y="80" textAnchor="middle" fontSize="22" fontWeight="900" fill="#B91C1C">
          A
        </text>
        <text x="60" y="99" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FEF08A">
          JILI
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full">
      <path d="M0 95 Q55 78 105 28" stroke="#EF4444" strokeWidth="4" fill="none" />
      <path d="M0 95 Q55 78 105 28 L105 95 Z" fill="#EF4444" opacity="0.22" />
      <g transform="translate(54 24) rotate(-24)">
        <path d="M4 18 L34 10 L42 15 L34 20 L10 22 Z" fill="#EF4444" />
        <polygon points="16,12 24,2 30,12" fill="#DC2626" />
      </g>
      <text
        x="60"
        y="88"
        textAnchor="middle"
        fontSize="14"
        fontStyle="italic"
        fontWeight="900"
        fill="#FCA5A5"
      >
        SPRIBE JET
      </text>
    </svg>
  );
}

export function HomePage({ onSelectGame }: HomePageProps) {
  const { setActivePage, user, wallet } = useAuth();
  const [favorites, setFavorites] = useState<string[]>(['super-ace', 'aviator']);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenGame = (engineId: GameId, catalogId: string) => {
    onSelectGame(engineId, catalogId);
    setActivePage('casino');
  };

  return (
    <div className="min-h-[calc(100vh-56px)] lg:min-h-0 bg-[#08242C] text-white lg:rounded-2xl lg:overflow-hidden lg:shadow-2xl lg:max-w-lg lg:mx-auto border-0 lg:border lg:border-white/10 pb-20 lg:pb-6 relative">
      {/* Clean Header Bar */}
      <div className="bg-[#08242C] h-[50px] px-4 flex items-center justify-between sticky top-0 z-20 border-b border-[#113A45]/70">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gradient-to-br from-[#FF512F] to-[#F09819] shadow-xs">
            <Flame className="w-4 h-4 text-white fill-white" />
          </span>
          <h1 className="font-sans text-[15.5px] font-bold tracking-normal text-white">
            জনপ্রিয় গেম ({HOME_GAMES.length}টি)
          </h1>
        </div>

        {user && wallet && (
          <button
            type="button"
            onClick={() => setActivePage('deposit')}
            className="px-2.5 py-1 rounded-full bg-[#0F3C48] border border-[#2A6F7F] text-[11px] font-mono-tabular font-bold text-[#FDE047] cursor-pointer"
          >
            ৳{wallet.balance.toLocaleString()}
          </button>
        )}
      </div>

      {/* Only Super Ace & Aviator */}
      <div className="px-3.5 pt-4 grid grid-cols-2 gap-3">
        {HOME_GAMES.map((game) => {
          const isFav = favorites.includes(game.id);
          return (
            <div
              key={game.id}
              onClick={() => handleOpenGame(game.engine, game.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenGame(game.engine, game.id);
                }
              }}
              className={`relative aspect-[0.88] rounded-xl overflow-hidden bg-gradient-to-b ${game.bgGradient} border border-[#24525E] shadow-md group cursor-pointer transition-transform active:scale-95`}
            >
              <div className="w-full h-full pb-4">
                <GameTileArtwork game={game} />
              </div>

              <span className="absolute top-0 left-0 bg-gradient-to-r from-[#FF4B1F] to-[#FF6A24] text-white text-[10px] font-bold px-2 py-0.5 rounded-br-lg shadow-xs leading-tight">
                গরম
              </span>

              <button
                type="button"
                aria-label={`${game.title} ফেভারিট`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(game.id);
                }}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/45 hover:bg-black/65 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    isFav ? 'text-[#FACC15] fill-[#FACC15]' : 'text-white/85 fill-white/85'
                  }`}
                />
              </button>

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent pt-4 pb-2 px-2 text-center">
                <p className="text-xs font-bold text-white truncate leading-tight">
                  {game.title}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
