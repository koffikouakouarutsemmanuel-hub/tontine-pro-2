import { useState, type FormEvent } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { CycleType, TontineSummary, User } from '../types';

interface CreateTontineViewProps {
  user: User;
  existingCount: number;
  onCancel: () => void;
  onCreated: (tontine: TontineSummary) => void;
  onGoPremium: () => void;
}

export function CreateTontineView({
  user,
  existingCount,
  onCancel,
  onCreated,
  onGoPremium,
}: CreateTontineViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('25000');
  const [cycle, setCycle] = useState<CycleType>('weekly');
  const [maxMembers, setMaxMembers] = useState('10');
  const [startDate, setStartDate] = useState(todayIso);
  const [autoTurnOrder, setAutoTurnOrder] = useState(true);
  const [includeCreator, setIncludeCreator] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsPremium, setNeedsPremium] = useState(
    user.plan === 'free' && existingCount >= 1,
  );

  const presets = [5000, 10000, 25000, 50000];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const numMembers = Number(maxMembers);
    if (user.plan === 'free' && existingCount >= 1) {
      setNeedsPremium(true);
      setError('Le plan Gratuit est limité à 1 tontine.');
      return;
    }
    if (user.plan === 'free' && numMembers > 10) {
      setNeedsPremium(true);
      setError('Le plan Gratuit autorise 10 membres maximum.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createTontine({
        name,
        amount: Number(amount),
        cycle,
        maxMembers: numMembers,
        startDate,
        autoTurnOrder,
        includeCreator,
      });
      onCreated(res.tontine);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code?.startsWith('PLAN_LIMIT')) {
          setNeedsPremium(true);
        }
      } else {
        setError('Erreur lors de la création de la tontine.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          aria-label="Retour au tableau de bord"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Créer une tontine</h1>
          <p className="text-sm text-slate-600">
            Configurez la cotisation en FCFA et le calendrier des tours.
          </p>
        </div>
      </div>

      {needsPremium && (
        <div className="rounded-2xl border border-[#FF7A00] bg-[#FF7A00]/5 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Limite du forfait Gratuit atteinte
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                Le forfait Gratuit inclut 1 tontine et 10 membres maximum. Passez à Premium
                (1 500 FCFA / mois) pour créer autant de tontines et membres que vous voulez.
              </p>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-[#FF7A00]" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onGoPremium}
            className="mt-4 min-h-[44px] rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00]"
          >
            Passer Premium
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div>
          <label htmlFor="tontine-name" className="block text-sm font-medium text-slate-700">
            Nom de la tontine
          </label>
          <input
            id="tontine-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Tontine des Amis de Cocody"
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
          />
        </div>

        <div>
          <label htmlFor="tontine-amount" className="block text-sm font-medium text-slate-700">
            Montant par cotisation (FCFA)
          </label>
          <input
            id="tontine-amount"
            type="number"
            min={500}
            step={500}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-base font-semibold text-slate-900 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(String(val))}
                className={`min-h-[36px] rounded-lg border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                  Number(amount) === val
                    ? 'border-[#FF7A00] bg-[#FF7A00]/10 text-[#FF7A00]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {val.toLocaleString('fr-FR')} FCFA
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">Cycle de cotisation</span>
          <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setCycle('weekly')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                cycle === 'weekly'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hebdomadaire
            </button>
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                cycle === 'monthly'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mensuel
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tontine-members" className="block text-sm font-medium text-slate-700">
              Nombre de membres
            </label>
            <input
              id="tontine-members"
              type="number"
              min={2}
              max={user.plan === 'free' ? 10 : 200}
              required
              value={maxMembers}
              onChange={(e) => setMaxMembers(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-base text-slate-900 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
            />
            {user.plan === 'free' && (
              <p className="mt-1 text-xs text-slate-500">Maximum 10 membres sur le plan Gratuit</p>
            )}
          </div>

          <div>
            <label htmlFor="tontine-start" className="block text-sm font-medium text-slate-700">
              Date de début
            </label>
            <input
              id="tontine-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={autoTurnOrder}
              onChange={(e) => setAutoTurnOrder(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-slate-300 accent-[#00A651]"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Ordre des tours automatique
              </span>
              <span className="block text-xs text-slate-500">
                Attribue automatiquement le numéro de passage de chaque membre ajouté.
              </span>
            </span>
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={includeCreator}
              onChange={(e) => setIncludeCreator(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-slate-300 accent-[#00A651]"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                M’inscrire comme 1er membre
              </span>
              <span className="block text-xs text-slate-500">
                Vous êtes automatiquement ajouté(e) au tour n°1 de cette tontine.
              </span>
            </span>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] rounded-xl bg-[#00A651] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#008F45] disabled:opacity-60"
          >
            {loading ? 'Création...' : 'Créer la tontine'}
          </button>
        </div>
      </form>
    </div>
  );
}
