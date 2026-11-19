import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { formatCiPhone, formatFcfa } from '../lib/format';
import {
  PLAN_DETAILS,
  type PaymentOperator,
  type SubscriptionTransaction,
  type User,
} from '../types';

interface SubscriptionPaymentViewProps {
  user: User;
  initialPlan?: 'premium' | 'premium_plus';
  onBack: () => void;
  onUpgraded: (user: User) => void;
}

const OPERATORS: {
  id: PaymentOperator;
  name: string;
  helper: string;
  accent: string;
  badgeText: string;
}[] = [
  {
    id: 'wave',
    name: 'Wave',
    helper: 'Entrez votre numéro Wave. Vous recevrez la confirmation immédiatement.',
    accent: 'border-[#1BA8F0] bg-[#1BA8F0]/5',
    badgeText: 'text-[#0B87C7]',
  },
  {
    id: 'orange_money',
    name: 'Orange Money',
    helper: 'Entrez votre numéro Orange Money Côte d’Ivoire.',
    accent: 'border-[#FF7A00] bg-[#FF7A00]/5',
    badgeText: 'text-[#FF7A00]',
  },
  {
    id: 'mtn_momo',
    name: 'MTN MoMo',
    helper: 'Entrez votre numéro MTN Mobile Money.',
    accent: 'border-[#EAB308] bg-[#FEF9C3]/40',
    badgeText: 'text-amber-700',
  },
];

export function SubscriptionPaymentView({
  user,
  initialPlan = 'premium',
  onBack,
  onUpgraded,
}: SubscriptionPaymentViewProps) {
  const [selectedPlan, setSelectedPlan] = useState<'premium' | 'premium_plus'>(
    user.plan === 'premium' ? 'premium_plus' : initialPlan,
  );
  const [operator, setOperator] = useState<PaymentOperator>('wave');
  const [phoneNumber, setPhoneNumber] = useState(user.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingTx, setPendingTx] = useState<SubscriptionTransaction | null>(null);
  const [confirmedPlan, setConfirmedPlan] = useState<'premium' | 'premium_plus' | null>(null);

  const selectedPrice = PLAN_DETAILS[selectedPlan].priceFcfa;
  const activeOperator = OPERATORS.find((o) => o.id === operator) ?? OPERATORS[0];

  useEffect(() => {
    if (!pendingTx || confirmedPlan) return;
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.verifySubscription(pendingTx.id);
        setConfirmedPlan(res.transaction.plan);
        onUpgraded(res.user);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'La vérification a pris du temps. Cliquez sur vérifier.',
        );
      }
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [pendingTx, confirmedPlan, onUpgraded]);

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.checkoutSubscription({
        plan: selectedPlan,
        operator,
        phoneNumber,
      });
      setPendingTx(res.transaction);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erreur lors du paiement.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualVerify = async () => {
    if (!pendingTx) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.verifySubscription(pendingTx.id);
      setConfirmedPlan(res.transaction.plan);
      onUpgraded(res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erreur de vérification.');
    } finally {
      setLoading(false);
    }
  };

  if (confirmedPlan) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#00A651]/40 bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-[#00A651]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Compte activé en {PLAN_DETAILS[confirmedPlan].name}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Votre paiement Mobile Money de{' '}
          <strong className="font-mono text-slate-900 tabular-nums">
            {formatFcfa(PLAN_DETAILS[confirmedPlan].priceFcfa)}
          </strong>{' '}
          a été confirmé. Toutes les fonctionnalités sont maintenant débloquées.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 min-h-[48px] w-full rounded-xl bg-[#00A651] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#008F45]"
        >
          Retourner à mes tontines
        </button>
      </div>
    );
  }

  if (pendingTx) {
    const opName = OPERATORS.find((o) => o.id === pendingTx.operator)?.name ?? 'Mobile Money';
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF7A00]/10 text-[#FF7A00]">
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
            Paiement en attente - Vérification
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Une demande de confirmation a été envoyée sur votre numéro{' '}
            <strong className="text-slate-900">{opName}</strong>. Votre compte passera en{' '}
            <strong className="text-[#00A651]">{PLAN_DETAILS[pendingTx.plan].name}</strong>{' '}
            automatiquement après vérification.
          </p>
        </div>

        <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Opérateur</span>
            <span className="font-semibold text-slate-900">{opName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Numéro</span>
            <span className="font-mono font-semibold text-slate-900">
              +225 {formatCiPhone(pendingTx.phoneNumber)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Montant</span>
            <span className="font-mono font-bold text-[#FF7A00] tabular-nums">
              {formatFcfa(pendingTx.amount)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Référence</span>
            <span className="font-mono text-xs font-semibold text-slate-700">
              {pendingTx.reference}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleManualVerify}
          className="mt-6 min-h-[48px] w-full rounded-xl bg-[#00A651] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#008F45] disabled:opacity-60"
        >
          {loading ? 'Vérification en cours...' : 'Confirmer la vérification maintenant'}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          aria-label="Retour"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Passer Premium
          </h1>
          <p className="text-sm text-slate-600">
            Forfait actuel : <strong className="text-slate-900">{PLAN_DETAILS[user.plan].name}</strong>
          </p>
        </div>
      </div>

      {/* Plan Selection */}
      <div className="grid gap-4 sm:grid-cols-2">
        {(['premium', 'premium_plus'] as const).map((tier) => {
          const info = PLAN_DETAILS[tier];
          const selected = selectedPlan === tier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedPlan(tier)}
              className={`rounded-2xl border-2 p-5 text-left transition-colors ${
                selected
                  ? 'border-[#FF7A00] bg-[#FF7A00]/5'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold text-slate-900">{info.name}</span>
                <span className="font-mono text-lg font-bold text-[#FF7A00] tabular-nums">
                  {formatFcfa(info.priceFcfa)}/mois
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                  <span>Tontines et membres illimités</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                  <span>Rappels WhatsApp en 1 clic</span>
                </li>
                {tier === 'premium_plus' && (
                  <>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                      <span>Export PDF complet des tontines</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                      <span>Support prioritaire Côte d’Ivoire</span>
                    </li>
                  </>
                )}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Ivory Coast Mobile Money Payment Form */}
      <form
        onSubmit={handleCheckout}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Choisissez votre moyen de paiement en Côte d’Ivoire
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {OPERATORS.map((op) => {
              const active = operator === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOperator(op.id)}
                  className={`min-h-[60px] rounded-xl border-2 p-3.5 text-left transition-colors ${
                    active ? op.accent : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className={`font-display text-base font-bold ${op.badgeText}`}>{op.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">Mobile Money CI</p>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs text-slate-600">{activeOperator.helper}</p>
        </div>

        <div>
          <label htmlFor="momo-phone" className="block text-sm font-medium text-slate-700">
            Numéro {activeOperator.name}
          </label>
          <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/20">
            <span className="border-r border-slate-200 px-3 py-2.5 font-mono text-sm font-semibold text-slate-600">
              +225
            </span>
            <input
              id="momo-phone"
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="07 08 12 34 56"
              className="w-full min-h-[44px] rounded-r-xl bg-transparent px-3.5 py-2.5 font-mono text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
            <span>Activation automatique après vérification</span>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] rounded-xl bg-[#FF7A00] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#E66E00] disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? 'Envoi en cours...' : `Payer ${formatFcfa(selectedPrice)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
