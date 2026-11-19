import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Download,
  Loader2,
  MessageCircle,
  Shuffle,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import {
  formatCiPhone,
  formatDateFr,
  formatDateTimeFr,
  formatFcfa,
  toWhatsAppNumber,
} from '../lib/format';
import { exportTontinePdf } from '../lib/pdfExport';
import {
  OPERATOR_LABELS,
  type PaymentOperator,
  type TontineMember,
  type TontineSummary,
  type User,
} from '../types';

interface TontineDetailsViewProps {
  user: User;
  tontine: TontineSummary;
  onBack: () => void;
  onUpdated: (tontine: TontineSummary) => void;
  onGoPremium: () => void;
}

const MOBILE_OPERATORS: {
  id: PaymentOperator;
  name: string;
  accent: string;
  textColor: string;
}[] = [
  {
    id: 'wave',
    name: 'Wave',
    accent: 'border-[#1BA8F0] bg-[#1BA8F0]/10',
    textColor: 'text-[#0B87C7]',
  },
  {
    id: 'orange_money',
    name: 'Orange Money',
    accent: 'border-[#FF7A00] bg-[#FF7A00]/10',
    textColor: 'text-[#FF7A00]',
  },
  {
    id: 'mtn_momo',
    name: 'MTN MoMo',
    accent: 'border-[#EAB308] bg-[#FEF9C3]/60',
    textColor: 'text-amber-700',
  },
];

export function TontineDetailsView({
  user,
  tontine,
  onBack,
  onUpdated,
  onGoPremium,
}: TontineDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<'members' | 'history'>('members');
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberOperator, setMemberOperator] = useState<PaymentOperator>('wave');

  // Member contribution Mobile Money modal state
  const [payingMember, setPayingMember] = useState<TontineMember | null>(null);
  const [payOperator, setPayOperator] = useState<PaymentOperator>('wave');
  const [payPhone, setPayPhone] = useState('');
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Turn receiver payout Mobile Money modal state
  const [showTurnPayout, setShowTurnPayout] = useState(false);
  const [payoutOperator, setPayoutOperator] = useState<PaymentOperator>('wave');
  const [payoutPhone, setPayoutPhone] = useState('');
  const [verifyingPayout, setVerifyingPayout] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needsPremium, setNeedsPremium] = useState(false);

  const cycleLabel = tontine.cycle === 'weekly' ? 'Hebdomadaire' : 'Mensuel';
  const isPremium = user.plan === 'premium' || user.plan === 'premium_plus';
  const isPremiumPlus = user.plan === 'premium_plus';

  const openMemberPaymentModal = (member: TontineMember) => {
    setActionError(null);
    setPayingMember(member);
    setPayOperator(member.preferredOperator || 'wave');
    setPayPhone(member.phone);
    setVerifyingPayment(false);
  };

  const handleConfirmMemberPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!payingMember) return;
    setActionError(null);
    setVerifyingPayment(true);
    setBusyId(payingMember.id);

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      const res = await api.markPayment(
        tontine.id,
        payingMember.id,
        true,
        payOperator,
        payPhone,
      );
      onUpdated(res.tontine);
      setPayingMember(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Erreur lors du paiement.');
    } finally {
      setVerifyingPayment(false);
      setBusyId(null);
    }
  };

  const handleUndoPaid = async (member: TontineMember) => {
    setActionError(null);
    setBusyId(member.id);
    try {
      const res = await api.markPayment(tontine.id, member.id, false);
      onUpdated(res.tontine);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setBusyId(null);
    }
  };

  const openTurnPayoutModal = () => {
    if (!tontine.currentReceiver) return;
    setActionError(null);
    setPayoutOperator(tontine.currentReceiver.preferredOperator || 'wave');
    setPayoutPhone(tontine.currentReceiver.phone);
    setVerifyingPayout(false);
    setShowTurnPayout(true);
  };

  const handleConfirmTurnPayout = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setVerifyingPayout(true);
    setBusyId('next_turn');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 1100));
      const res = await api.nextTurn(tontine.id, payoutOperator, payoutPhone);
      onUpdated(res.tontine);
      setShowTurnPayout(false);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Impossible de verser le tour.',
      );
    } finally {
      setVerifyingPayout(false);
      setBusyId(null);
    }
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setNeedsPremium(false);
    setBusyId('add_member');

    try {
      const res = await api.addMember(tontine.id, {
        name: memberName,
        phone: memberPhone,
        preferredOperator: memberOperator,
      });
      onUpdated(res.tontine);
      setMemberName('');
      setMemberPhone('');
      setMemberOperator('wave');
      setShowAddMember(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
        if (err.code === 'PLAN_LIMIT_MEMBERS') {
          setNeedsPremium(true);
        }
      } else {
        setActionError("Impossible d'ajouter ce membre.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setActionError(null);
    setBusyId(`del_${memberId}`);
    try {
      const res = await api.removeMember(tontine.id, memberId);
      onUpdated(res.tontine);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Suppression impossible.');
    } finally {
      setBusyId(null);
    }
  };

  const handleShuffle = async () => {
    setActionError(null);
    setBusyId('shuffle');
    try {
      const res = await api.shuffleOrder(tontine.id);
      onUpdated(res.tontine);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Erreur lors du tirage.');
    } finally {
      setBusyId(null);
    }
  };

  const handleWhatsAppRemind = (member: TontineMember) => {
    if (!isPremium) {
      onGoPremium();
      return;
    }
    const opText = member.preferredOperator
      ? ` via ${OPERATOR_LABELS[member.preferredOperator]}`
      : '';
    const msg = encodeURIComponent(
      `Bonjour ${member.name}, petit rappel pour votre cotisation de ${formatFcfa(tontine.amount)}${opText} à la tontine "${tontine.name}" (Tour #${tontine.currentTurn}, échéance ${formatDateFr(tontine.nextPaymentDate)}). Merci !`,
    );
    const num = toWhatsAppNumber(member.phone);
    const link = document.createElement('a');
    link.href = `https://wa.me/${num}?text=${msg}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleExportPdf = () => {
    if (!isPremiumPlus) {
      onGoPremium();
      return;
    }
    exportTontinePdf(tontine);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            aria-label="Retour au tableau de bord"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-bold text-slate-900">
              {tontine.name}
            </h1>
            <p className="text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                {formatFcfa(tontine.amount)}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{cycleLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>
                {tontine.members.length}/{tontine.maxMembers} membres
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
            <span>{isPremiumPlus ? 'Exporter PDF' : 'PDF (Premium Pro)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setShowAddMember(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00] whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Ajouter un membre</span>
          </button>
        </div>
      </div>

      {/* Turn & Receivers Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#00A651]/40 bg-[#00A651]/5 p-4">
          <p className="text-xs font-medium text-[#008F45]">
            Bénéficiaire actuel (Tour {tontine.currentTurn})
          </p>
          <p className="mt-1.5 truncate font-display text-lg font-bold text-slate-900">
            {tontine.currentReceiver ? tontine.currentReceiver.name : 'Aucun membre'}
          </p>
          {tontine.currentReceiver && (
            <p className="mt-0.5 font-mono text-xs text-slate-600">
              {formatCiPhone(tontine.currentReceiver.phone)}
              {tontine.currentReceiver.preferredOperator
                ? ` · ${OPERATOR_LABELS[tontine.currentReceiver.preferredOperator]}`
                : ''}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Prochain bénéficiaire</p>
          <p className="mt-1.5 truncate font-display text-lg font-bold text-slate-900">
            {tontine.nextReceiver ? tontine.nextReceiver.name : '—'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Échéance : {formatDateFr(tontine.nextPaymentDate)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Cagnotte du tour</p>
          <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {formatFcfa(tontine.currentTurnCollected)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            sur {formatFcfa(tontine.expectedTurnTotal)} ({tontine.paidCount}/{tontine.members.length} payés)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total cumulé</p>
            <p className="mt-1.5 font-mono text-lg font-bold text-[#00A651] tabular-nums">
              {formatFcfa(tontine.totalCollectedAllTime)}
            </p>
          </div>
          <button
            type="button"
            disabled={busyId === 'next_turn' || tontine.members.length === 0}
            onClick={openTurnPayoutModal}
            className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            <span>Payer le tour (Mobile Money)</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{actionError}</span>
          {needsPremium && (
            <button
              type="button"
              onClick={onGoPremium}
              className="min-h-[40px] shrink-0 rounded-xl bg-[#FF7A00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E66E00]"
            >
              Passer Premium
            </button>
          )}
        </div>
      )}

      {/* Segmented View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
              activeTab === 'members'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Membres ({tontine.members.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Historique ({tontine.history.length})
          </button>
        </div>

        {activeTab === 'members' && tontine.members.length > 1 && (
          <button
            type="button"
            disabled={busyId === 'shuffle'}
            onClick={handleShuffle}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#FF7A00]" aria-hidden="true" />
            <span>Tirer l’ordre automatique</span>
          </button>
        )}
      </div>

      {/* Members List */}
      {activeTab === 'members' ? (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {tontine.members.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">
                Aucun membre dans cette tontine. Ajoutez vos premiers participants pour démarrer.
              </p>
              <button
                type="button"
                onClick={() => setShowAddMember(true)}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-semibold text-white"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Ajouter un membre</span>
              </button>
            </div>
          ) : (
            tontine.members.map((m) => {
              const isCurrentReceiver = tontine.currentReceiver?.id === m.id;
              const isBusy = busyId === m.id || busyId === `del_${m.id}`;

              return (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
                        isCurrentReceiver
                          ? 'bg-[#00A651] text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      #{m.turnOrder}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="truncate font-semibold text-slate-900">{m.name}</p>
                        {isCurrentReceiver && (
                          <span className="text-xs font-semibold text-[#00A651]">
                            · Reçoit ce tour
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {formatCiPhone(m.phone)}
                        {m.preferredOperator ? ` · ${OPERATOR_LABELS[m.preferredOperator]}` : ''}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                        {m.hasPaidCurrentTurn ? (
                          <span className="inline-flex items-center gap-1 text-[#00A651]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Payé ({formatFcfa(tontine.amount)})
                              {m.lastPaymentOperator
                                ? ` via ${OPERATOR_LABELS[m.lastPaymentOperator]}`
                                : ''}
                              {m.lastPaymentRef ? ` · ${m.lastPaymentRef}` : ''}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#FF7A00]">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>En attente de cotisation</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {m.hasPaidCurrentTurn ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUndoPaid(m)}
                        className="min-h-[44px] flex-1 sm:flex-initial rounded-xl border border-[#00A651]/40 bg-[#00A651]/10 px-4 py-2 text-sm font-semibold text-[#008F45] transition-colors hover:bg-[#00A651]/20 whitespace-nowrap"
                      >
                        Payé ✓
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openMemberPaymentModal(m)}
                        className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-[#00A651] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#008F45] whitespace-nowrap"
                      >
                        Marquer comme payé
                      </button>
                    )}

                    {!m.hasPaidCurrentTurn && (
                      <button
                        type="button"
                        onClick={() => handleWhatsAppRemind(m)}
                        title={
                          isPremium
                            ? 'Envoyer un rappel WhatsApp'
                            : 'Disponible avec le plan Premium'
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <MessageCircle className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
                        <span>{isPremium ? 'Rappel WhatsApp' : 'WhatsApp (Premium)'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveMember(m.id)}
                      aria-label={`Retirer ${m.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* History List */
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {tontine.history.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">Aucune opération enregistrée.</p>
          ) : (
            tontine.history.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{item.note}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Tour {item.turn} · {formatDateTimeFr(item.createdAt)}
                  </p>
                </div>
                {item.amount > 0 && (
                  <p
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      item.type === 'payout' ? 'text-[#FF7A00]' : 'text-[#00A651]'
                    }`}
                  >
                    {item.type === 'payout' ? '− ' : '+ '}
                    {formatFcfa(item.amount)}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Member Mobile Money Contribution Modal */}
      {payingMember && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-pay-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 id="member-pay-title" className="font-display text-xl font-bold text-slate-900">
                Paiement de {payingMember.name}
              </h2>
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => setPayingMember(null)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {verifyingPayment ? (
              <div className="py-8 text-center">
                <Loader2
                  className="mx-auto h-10 w-10 animate-spin text-[#FF7A00]"
                  aria-hidden="true"
                />
                <p className="mt-4 font-display text-lg font-bold text-slate-900">
                  Paiement en attente - Vérification
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Validation {OPERATOR_LABELS[payOperator]} de{' '}
                  <strong className="font-mono">{formatFcfa(tontine.amount)}</strong> en cours...
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmMemberPayment} className="mt-4 space-y-4">
                <p className="text-sm text-slate-600">
                  Choisissez le mode Mobile Money utilisé pour régler la cotisation de{' '}
                  <strong className="font-mono text-slate-900">{formatFcfa(tontine.amount)}</strong>{' '}
                  (Tour {tontine.currentTurn}).
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {MOBILE_OPERATORS.map((op) => {
                    const active = payOperator === op.id;
                    return (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setPayOperator(op.id)}
                        className={`min-h-[56px] rounded-xl border-2 p-2.5 text-center transition-colors ${
                          active ? op.accent : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className={`block font-display text-xs font-bold ${op.textColor}`}>
                          {op.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label htmlFor="pay-phone" className="block text-sm font-medium text-slate-700">
                    Numéro {OPERATOR_LABELS[payOperator]}
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/20">
                    <span className="border-r border-slate-200 px-3 py-2.5 font-mono text-sm font-semibold text-slate-600">
                      +225
                    </span>
                    <input
                      id="pay-phone"
                      type="tel"
                      required
                      value={payPhone}
                      onChange={(e) => setPayPhone(e.target.value)}
                      className="w-full min-h-[44px] rounded-r-xl bg-transparent px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setPayingMember(null)}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="min-h-[48px] rounded-xl bg-[#00A651] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#008F45]"
                  >
                    Confirmer ({formatFcfa(tontine.amount)})
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Turn Receiver Mobile Money Payout Modal */}
      {showTurnPayout && tontine.currentReceiver && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="turn-payout-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 id="turn-payout-title" className="font-display text-xl font-bold text-slate-900">
                Payer le tour #{tontine.currentTurn}
              </h2>
              <button
                type="button"
                disabled={verifyingPayout}
                onClick={() => setShowTurnPayout(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {verifyingPayout ? (
              <div className="py-8 text-center">
                <Loader2
                  className="mx-auto h-10 w-10 animate-spin text-[#00A651]"
                  aria-hidden="true"
                />
                <p className="mt-4 font-display text-lg font-bold text-slate-900">
                  Paiement en attente - Vérification
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Transfert de{' '}
                  <strong className="font-mono text-slate-900">
                    {formatFcfa(tontine.currentTurnCollected)}
                  </strong>{' '}
                  à {tontine.currentReceiver.name} via {OPERATOR_LABELS[payoutOperator]}...
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmTurnPayout} className="mt-4 space-y-4">
                <div className="rounded-xl border border-[#00A651]/30 bg-[#00A651]/5 p-4">
                  <p className="text-xs font-medium text-[#008F45]">Bénéficiaire du tour</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-slate-900">
                    {tontine.currentReceiver.name}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-[#00A651] tabular-nums">
                    Cagnotte à verser : {formatFcfa(tontine.currentTurnCollected)}
                  </p>
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-700">
                    Mode de versement Mobile Money
                  </span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {MOBILE_OPERATORS.map((op) => {
                      const active = payoutOperator === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setPayoutOperator(op.id)}
                          className={`min-h-[56px] rounded-xl border-2 p-2.5 text-center transition-colors ${
                            active ? op.accent : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className={`block font-display text-xs font-bold ${op.textColor}`}>
                            {op.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="payout-phone" className="block text-sm font-medium text-slate-700">
                    Numéro {OPERATOR_LABELS[payoutOperator]} du bénéficiaire
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/20">
                    <span className="border-r border-slate-200 px-3 py-2.5 font-mono text-sm font-semibold text-slate-600">
                      +225
                    </span>
                    <input
                      id="payout-phone"
                      type="tel"
                      required
                      value={payoutPhone}
                      onChange={(e) => setPayoutPhone(e.target.value)}
                      className="w-full min-h-[44px] rounded-r-xl bg-transparent px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowTurnPayout(false)}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="min-h-[48px] rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00]"
                  >
                    Verser &amp; passer au tour suivant
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Page 6: Add Member Sheet / Modal */}
      {showAddMember && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 id="add-member-title" className="font-display text-xl font-bold text-slate-900">
                Ajouter un membre
              </h2>
              <button
                type="button"
                onClick={() => setShowAddMember(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Le nouveau membre recevra automatiquement le prochain numéro de tour.
            </p>

            <form onSubmit={handleAddMember} className="mt-5 space-y-4">
              <div>
                <label htmlFor="member-name" className="block text-sm font-medium text-slate-700">
                  Nom complet
                </label>
                <input
                  id="member-name"
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Ex : Konan Serge"
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
                />
              </div>

              <div>
                <label htmlFor="member-phone" className="block text-sm font-medium text-slate-700">
                  Numéro de téléphone
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/20">
                  <span className="border-r border-slate-200 px-3 py-2.5 font-mono text-sm font-semibold text-slate-600">
                    +225
                  </span>
                  <input
                    id="member-phone"
                    type="tel"
                    required
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    placeholder="07 45 67 89 01"
                    className="w-full min-h-[44px] rounded-r-xl bg-transparent px-3.5 py-2.5 font-mono text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700">
                  Méthode de paiement préférée
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {MOBILE_OPERATORS.map((op) => {
                    const active = memberOperator === op.id;
                    return (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setMemberOperator(op.id)}
                        className={`min-h-[48px] rounded-xl border-2 px-2 py-2 text-center transition-colors ${
                          active ? op.accent : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className={`block font-display text-xs font-bold ${op.textColor}`}>
                          {op.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'add_member'}
                  className="min-h-[48px] rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00] disabled:opacity-60"
                >
                  {busyId === 'add_member' ? 'Ajout...' : 'Ajouter le membre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
