import { AlertCircle, CheckCircle2, PlayCircle, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { playTone } from '../lib/sound';
import type { PredictionPick, SportKind, SportMatch } from '../types';

export function SportsPage() {
  const {
    user,
    wallet,
    matches,
    predictions,
    soundEnabled,
    updateWallet,
    upsertPrediction,
    openAuthModal,
  } = useAuth();

  const [sportFilter, setSportFilter] = useState<'all' | SportKind>('all');
  const [selectedMatch, setSelectedMatch] = useState<SportMatch | null>(null);
  const [selectedPick, setSelectedPick] = useState<PredictionPick | null>(null);
  const [stake, setStake] = useState<number>(100);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredMatches =
    sportFilter === 'all' ? matches : matches.filter((m) => m.sport === sportFilter);

  const selectedOdds =
    selectedMatch && selectedPick
      ? selectedPick === 'home'
        ? selectedMatch.odds.home
        : selectedPick === 'away'
          ? selectedMatch.odds.away
          : selectedMatch.odds.draw || null
      : null;

  const selectedLabel =
    selectedMatch && selectedPick
      ? selectedPick === 'home'
        ? selectedMatch.homeTeam
        : selectedPick === 'away'
          ? selectedMatch.awayTeam
          : 'Draw'
      : '';

  const potentialPayout = selectedOdds ? Math.round(stake * selectedOdds) : 0;

  const handleSelectPick = (match: SportMatch, pick: PredictionPick) => {
    if (match.status === 'settled') return;
    setSelectedMatch(match);
    setSelectedPick(pick);
    setFeedback(null);
  };

  const handlePlacePrediction = async () => {
    setFeedback(null);
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!selectedMatch || !selectedPick) {
      setFeedback({ type: 'err', text: 'Select a match outcome from the listings first.' });
      return;
    }
    if (stake < 10 || stake > 10000) {
      setFeedback({ type: 'err', text: 'Demo stake must be between 10 and 10,000 Virtual Coins.' });
      return;
    }
    if (wallet && wallet.balance < stake) {
      setFeedback({ type: 'err', text: 'Insufficient Virtual Coin balance for this prediction.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.placePrediction(selectedMatch.id, selectedPick, stake);
      updateWallet(res.wallet);
      upsertPrediction(res.prediction);
      if (soundEnabled) playTone('click');
      setFeedback({
        type: 'ok',
        text: `Demo prediction placed on ${res.prediction.pickLabel} (${res.prediction.odds.toFixed(2)}x).`,
      });
      setSelectedMatch(null);
      setSelectedPick(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit prediction.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateMatch = async (predictionId: string) => {
    setSimulatingId(predictionId);
    setFeedback(null);
    try {
      const res = await api.simulatePredictionResult(predictionId);
      updateWallet(res.wallet);
      upsertPrediction(res.prediction);
      const won = res.prediction.status === 'won';
      if (soundEnabled) playTone(won ? 'win' : 'loss');
      setFeedback({
        type: 'ok',
        text: won
          ? `Simulated Match Result · ${res.prediction.matchLabel} won! +${res.prediction.actualPayout.toLocaleString()} Virtual Coins`
          : `Simulated Match Result · ${res.prediction.matchLabel} settled without return.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to simulate match outcome.',
      });
    } finally {
      setSimulatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/50 bg-[#0A110E] p-6 md:p-8">
        <img
          src="/src/assets/images/sports_arena_cover_1796541488698.jpg"
          alt="BDKING99 floodlit football and cricket stadium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070A09] via-[#070A09]/85 to-transparent"
        />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#D4AF37] font-medium mb-1">
              Simulated Odds · Virtual Coin Prediction Arena
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F5F2EA]">
              Football &amp; Cricket Demo Sportsbook
            </h1>
          </div>

          {/* Sport Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D0B]/90 border border-emerald-900/50">
            {[
              { id: 'all' as const, label: 'All Fixtures' },
              { id: 'football' as const, label: 'Football' },
              { id: 'cricket' as const, label: 'Cricket' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSportFilter(tab.id)}
                className={`min-h-[40px] px-4 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  sportFilter === tab.id
                    ? 'bg-[#0E4D39] text-[#F6DC8C]'
                    : 'text-[#B9C4BE] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/70 border-emerald-600/50 text-emerald-200'
              : 'bg-red-950/60 border-red-700/50 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Match Listings */}
        <div className="lg:col-span-8 space-y-4">
          {filteredMatches.map((match) => {
            const isSelected = selectedMatch?.id === match.id;
            return (
              <article
                key={match.id}
                className="rounded-xl bg-[#0D1411] border border-emerald-900/45 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#8FA097]">
                  <span>
                    {match.sport === 'football' ? 'Football' : 'Cricket'} · {match.league}
                  </span>
                  <span className="font-mono-tabular text-[#D4AF37]">
                    {match.status === 'settled'
                      ? `Settled (${match.result?.toUpperCase()})`
                      : `${match.startTime} · ${match.scoreText}`}
                  </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-base md:text-lg font-semibold text-[#F5F2EA]">
                      {match.homeTeam} <span className="text-[#7E9087] font-normal">vs</span>{' '}
                      {match.awayTeam}
                    </h2>
                    <p className="text-xs text-[#95A79E]">
                      Demo odds only · Select an outcome to build your virtual prediction slip
                    </p>
                  </div>

                  {/* Odds Buttons */}
                  <div className="grid grid-cols-3 gap-2 shrink-0 min-w-[240px]">
                    <button
                      type="button"
                      disabled={match.status === 'settled'}
                      onClick={() => handleSelectPick(match, 'home')}
                      className={`min-h-[48px] px-3 py-1.5 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-50 ${
                        isSelected && selectedPick === 'home'
                          ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                          : 'bg-[#080D0B] border-emerald-900/50 hover:border-[#D4AF37]/60 text-[#F5F2EA]'
                      }`}
                    >
                      <span className="block text-[11px] text-[#8FA097]">Home</span>
                      <span className="font-mono-tabular text-sm font-bold text-[#F6DC8C]">
                        {match.odds.home.toFixed(2)}
                      </span>
                    </button>

                    {match.odds.draw ? (
                      <button
                        type="button"
                        disabled={match.status === 'settled'}
                        onClick={() => handleSelectPick(match, 'draw')}
                        className={`min-h-[48px] px-3 py-1.5 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-50 ${
                          isSelected && selectedPick === 'draw'
                            ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                            : 'bg-[#080D0B] border-emerald-900/50 hover:border-[#D4AF37]/60 text-[#F5F2EA]'
                        }`}
                      >
                        <span className="block text-[11px] text-[#8FA097]">Draw</span>
                        <span className="font-mono-tabular text-sm font-bold text-[#F6DC8C]">
                          {match.odds.draw.toFixed(2)}
                        </span>
                      </button>
                    ) : (
                      <div className="min-h-[48px] rounded-lg border border-emerald-950/60 bg-[#080C0A] flex items-center justify-center text-[11px] text-[#5F7068]">
                        No Draw
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={match.status === 'settled'}
                      onClick={() => handleSelectPick(match, 'away')}
                      className={`min-h-[48px] px-3 py-1.5 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-50 ${
                        isSelected && selectedPick === 'away'
                          ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                          : 'bg-[#080D0B] border-emerald-900/50 hover:border-[#D4AF37]/60 text-[#F5F2EA]'
                      }`}
                    >
                      <span className="block text-[11px] text-[#8FA097]">Away</span>
                      <span className="font-mono-tabular text-sm font-bold text-[#F6DC8C]">
                        {match.odds.away.toFixed(2)}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Demo Prediction Slip */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#0D1411] border border-[#D4AF37]/30 p-5 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-[#F5F2EA]">Demo Prediction Slip</h3>
            <Trophy className="w-5 h-5 text-[#D4AF37]" />
          </div>

          {!selectedMatch || !selectedPick ? (
            <div className="p-4 rounded-xl bg-[#080D0B] border border-emerald-950 text-xs text-[#8FA097] leading-relaxed">
              Click any Home, Draw, or Away odds button on a Football or Cricket match to configure
              a virtual coin prediction.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#080D0B] border border-emerald-900/60 space-y-2">
                <p className="text-xs text-[#8FA097]">{selectedMatch.league}</p>
                <p className="text-sm font-semibold text-[#F5F2EA]">
                  {selectedMatch.homeTeam} vs {selectedMatch.awayTeam}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-emerald-950 text-xs">
                  <span className="text-[#C4D0C9]">Pick: {selectedLabel}</span>
                  <span className="font-mono-tabular font-bold text-[#F6DC8C]">
                    {selectedOdds?.toFixed(2)}x
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#95A79E]">
                  Virtual Coin Stake
                </label>
                <div className="flex gap-2">
                  {[50, 100, 250, 500].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setStake(p)}
                      className={`min-h-[40px] flex-1 rounded-lg text-xs font-mono-tabular border cursor-pointer ${
                        stake === p
                          ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                          : 'bg-[#080D0B] border-emerald-900/50 text-[#B9C4BE]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={stake}
                  onChange={(e) => setStake(Math.max(1, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA]"
                />
              </div>

              <div className="flex items-center justify-between text-sm pt-1">
                <span className="text-[#95A79E]">Simulated Potential Return</span>
                <span className="font-mono-tabular font-bold text-emerald-400">
                  {potentialPayout.toLocaleString()} Coins
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlacePrediction}
                className="w-full min-h-[48px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
              >
                {submitting
                  ? 'Placing Prediction...'
                  : user
                    ? 'Submit Demo Prediction'
                    : 'Sign In to Place Prediction'}
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* User's Demo Prediction History */}
      <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-5 md:p-6">
        <h3 className="text-lg font-semibold text-[#F5F2EA] mb-1">Your Sports Prediction Slips</h3>
        <p className="text-xs text-[#8FA097] mb-4">
          All odds and match settlements are virtual coin simulations. You can run an instant match
          result simulation on pending slips below.
        </p>

        {!user ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-[#8FA097]">
              Sign in or register a demo account to place and track Football and Cricket predictions.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="min-h-[42px] px-5 rounded-lg bg-[#0E4D39] text-[#F6DC8C] text-xs font-medium cursor-pointer"
            >
              Create Demo Account
            </button>
          </div>
        ) : predictions.length === 0 ? (
          <p className="text-sm text-[#8FA097] py-6 text-center">
            No demo sports predictions placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-950 text-xs text-[#8FA097]">
                  <th className="py-2.5 pr-4 font-medium">Match</th>
                  <th className="py-2.5 pr-4 font-medium">Selection</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Stake</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Potential</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/70">
                {predictions.map((slip) => (
                  <tr key={slip.id} className="hover:bg-[#111B17]">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#F5F2EA]">{slip.matchLabel}</p>
                      <p className="text-xs text-[#7E9087] capitalize">{slip.sport}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#C4D0C9]">
                      {slip.pickLabel} ({slip.odds.toFixed(2)}x)
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular text-[#C4D0C9]">
                      {slip.stake.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular text-[#F6DC8C]">
                      {slip.potentialPayout.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium">
                      {slip.status === 'won' && (
                        <span className="text-emerald-400">
                          Won (+{slip.actualPayout.toLocaleString()})
                        </span>
                      )}
                      {slip.status === 'lost' && <span className="text-[#8FA097]">Settled (0)</span>}
                      {slip.status === 'pending' && <span className="text-amber-300">Pending</span>}
                    </td>
                    <td className="py-3 text-right">
                      {slip.status === 'pending' ? (
                        <button
                          type="button"
                          disabled={simulatingId === slip.id}
                          onClick={() => handleSimulateMatch(slip.id)}
                          className="min-h-[36px] px-3 rounded-md bg-[#0E4D39] hover:bg-[#126148] text-[#F6DC8C] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>
                            {simulatingId === slip.id ? 'Simulating...' : 'Simulate Result'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#5F7068]">Finalized</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
