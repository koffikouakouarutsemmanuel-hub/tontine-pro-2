import { Calendar, ChevronRight, Plus, Users } from 'lucide-react';
import { PLAN_DETAILS, type TontineSummary, type User } from '../types';
import { formatDateFr, formatFcfa } from '../lib/format';

interface DashboardViewProps {
  user: User;
  tontines: TontineSummary[];
  loading: boolean;
  onOpenTontine: (id: string) => void;
  onCreateTontine: () => void;
  onGoPremium: () => void;
}

export function DashboardView({
  user,
  tontines,
  loading,
  onOpenTontine,
  onCreateTontine,
  onGoPremium,
}: DashboardViewProps) {
  const totalCollected = tontines.reduce((sum, t) => sum + t.totalCollectedAllTime, 0);
  const earliestNextDate =
    tontines.length > 0
      ? [...tontines].sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))[0]
          .nextPaymentDate
      : null;

  const isFreeLimitReached = user.plan === 'free' && tontines.length >= 1;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Bonjour, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Forfait {PLAN_DETAILS[user.plan].name} · Suivi de vos tontines en FCFA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.plan === 'free' && (
            <button
              type="button"
              onClick={onGoPremium}
              className="min-h-[44px] rounded-xl border border-[#FF7A00] bg-white px-4 py-2 text-sm font-semibold text-[#FF7A00] transition-colors hover:bg-[#FF7A00]/5 whitespace-nowrap"
            >
              Passer Premium
            </button>
          )}
          <button
            type="button"
            onClick={isFreeLimitReached ? onGoPremium : onCreateTontine}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isFreeLimitReached ? 'Débloquer + de tontines' : 'Nouvelle tontine'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total collecté</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#00A651] tabular-nums">
            {formatFcfa(totalCollected)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Mes tontines</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {tontines.length}
            {user.plan === 'free' ? (
              <span className="font-sans text-sm font-normal text-slate-500"> / 1 max</span>
            ) : null}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Prochaine échéance</p>
          <p className="mt-2 font-display text-xl font-bold text-slate-900">
            {earliestNextDate ? formatDateFr(earliestNextDate) : 'Aucune'}
          </p>
        </div>
      </div>

      {/* Tontines List */}
      <section aria-labelledby="tontines-list-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="tontines-list-heading"
            className="font-display text-lg font-bold text-slate-900"
          >
            Liste de mes tontines
          </h2>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : tontines.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Users className="mx-auto h-10 w-10 text-[#FF7A00]" aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              Aucune tontine pour le moment
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Créez votre première tontine en FCFA, ajoutez vos membres et suivez chaque tour sans
              effort.
            </p>
            <button
              type="button"
              onClick={onCreateTontine}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Créer ma première tontine</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {tontines.map((t) => {
              const cycleLabel = t.cycle === 'weekly' ? 'Hebdomadaire' : 'Mensuel';
              const progressPct =
                t.members.length > 0 ? Math.round((t.paidCount / t.members.length) * 100) : 0;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTontine(t.id)}
                  className="group w-full rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#FF7A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-lg font-bold text-slate-900 group-hover:text-[#FF7A00]">
                        {t.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-700 tabular-nums">
                          {formatFcfa(t.amount)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{cycleLabel}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Tour {t.currentTurn}</span>
                      </p>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF7A00]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Bénéficiaire du tour</p>
                      <p className="mt-0.5 truncate font-semibold text-[#00A651]">
                        {t.currentReceiver ? t.currentReceiver.name : 'Aucun membre'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Prochaine date</p>
                      <p className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-900">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{formatDateFr(t.nextPaymentDate)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Cotisations :{' '}
                        <strong className="font-mono tabular-nums text-slate-900">
                          {t.paidCount}/{t.members.length}
                        </strong>{' '}
                        payés
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatFcfa(t.currentTurnCollected)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#00A651] transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
