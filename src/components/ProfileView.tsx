import { Check, LogOut, PhoneCall } from 'lucide-react';
import { PLAN_DETAILS, type User } from '../types';
import { formatCiPhone, formatFcfa } from '../lib/format';

interface ProfileViewProps {
  user: User;
  onGoPremium: () => void;
  onLogout: () => void;
}

export function ProfileView({ user, onGoPremium, onLogout }: ProfileViewProps) {
  const planInfo = PLAN_DETAILS[user.plan];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Mon compte</h1>
        <p className="mt-1 text-sm text-slate-600">
          Informations personnelles et gestion de votre abonnement.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-500">Nom complet</p>
            <p className="mt-1 font-display text-base font-bold text-slate-900">{user.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Numéro de téléphone</p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900">
              +225 {formatCiPhone(user.phone)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Abonnement actif</p>
            <p className="mt-1 font-display text-xl font-bold text-[#00A651]">
              {planInfo.name} ·{' '}
              <span className="font-mono tabular-nums">{formatFcfa(planInfo.priceFcfa)}</span>
              {planInfo.priceFcfa > 0 ? '/mois' : ''}
            </p>
            <p className="mt-1 text-sm text-slate-600">{planInfo.subtitle}</p>
          </div>

          {user.plan !== 'premium_plus' && (
            <button
              type="button"
              onClick={onGoPremium}
              className="min-h-[44px] shrink-0 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00] whitespace-nowrap"
            >
              {user.plan === 'free' ? 'Passer Premium' : 'Passer Premium Pro'}
            </button>
          )}
        </div>

        <ul className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-sm text-slate-700 sm:grid-cols-2">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
            <span>
              {planInfo.maxTontines === null ? 'Tontines illimitées' : '1 tontine active'}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
            <span>
              {planInfo.maxMembers === null ? 'Membres illimités' : 'Max 10 membres'}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Check
              className={`h-4 w-4 ${planInfo.whatsappReminders ? 'text-[#00A651]' : 'text-slate-300'}`}
              aria-hidden="true"
            />
            <span className={planInfo.whatsappReminders ? '' : 'text-slate-400'}>
              Rappels WhatsApp
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Check
              className={`h-4 w-4 ${planInfo.pdfExport ? 'text-[#00A651]' : 'text-slate-300'}`}
              aria-hidden="true"
            />
            <span className={planInfo.pdfExport ? '' : 'text-slate-400'}>
              Export PDF &amp; Support prioritaire
            </span>
          </li>
        </ul>

        {planInfo.prioritySupport && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#00A651]/30 bg-[#00A651]/5 p-3.5 text-sm text-slate-800">
            <PhoneCall className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
            <span>
              Support prioritaire Abidjan actif :{' '}
              <strong className="font-mono">+225 07 00 00 99 00</strong>
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        <span>Se déconnecter</span>
      </button>
    </div>
  );
}
