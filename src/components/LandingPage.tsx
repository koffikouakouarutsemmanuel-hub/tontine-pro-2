import { useState } from 'react';
import { ArrowRight, Check, Smartphone } from 'lucide-react';
import { PLAN_DETAILS, type PlanTier, type User } from '../types';
import { formatFcfa } from '../lib/format';

interface LandingPageProps {
  currentUser: User | null;
  onGoAuth: (mode: 'login' | 'register', targetPlan?: 'premium' | 'premium_plus') => void;
  onGoDashboard: () => void;
  onSelectPlan: (plan: 'premium' | 'premium_plus') => void;
}

export function LandingPage({
  currentUser,
  onGoAuth,
  onGoDashboard,
  onSelectPlan,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [payImgFailed, setPayImgFailed] = useState(false);

  const handlePlanClick = (tier: PlanTier) => {
    if (tier === 'free') {
      if (currentUser) {
        onGoDashboard();
      } else {
        onGoAuth('register');
      }
      return;
    }
    if (currentUser) {
      onSelectPlan(tier);
    } else {
      onGoAuth('register', tier);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#avantages"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Avantages
            </a>
            <a
              href="#mobile-money"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Mobile Money
            </a>
            <a
              href="#tarifs"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Tarifs
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={onGoDashboard}
                className="min-h-[44px] rounded-xl bg-[#00A651] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#008F45] whitespace-nowrap shrink-0"
              >
                Tableau de bord
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onGoAuth('login')}
                className="min-h-[44px] rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Se connecter
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 lg:pt-16 lg:pb-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[#00A651]">
                Côte d’Ivoire · Gestion en FCFA
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl text-balance">
                Tontine Pro
              </h1>
              <p className="mt-3 font-display text-xl font-semibold text-slate-700 sm:text-2xl text-balance">
                Gérez vos tontines facilement
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                Suivez les cotisations de vos membres en FCFA, automatisez l’ordre des tours et
                envoyez des rappels WhatsApp depuis votre téléphone. Pensé pour les commerçants,
                associations et familles à Abidjan et partout en Côte d’Ivoire.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => (currentUser ? onGoDashboard() : onGoAuth('register'))}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#E66E00] active:scale-[0.99] whitespace-nowrap shrink-0"
                >
                  <span>Créer un compte</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => (currentUser ? onGoDashboard() : onGoAuth('login'))}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.99] whitespace-nowrap shrink-0"
                >
                  {currentUser ? 'Accéder à mes tontines' : 'Se connecter'}
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                <span>Gratuit jusqu’à 10 membres</span>
                <span aria-hidden="true">·</span>
                <span>Wave, Orange Money &amp; MTN MoMo</span>
                <span aria-hidden="true">·</span>
                <span>100% adapté mobile</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_abidjan_tontine_1794915027831.jpg"
                    alt="Membres d’une tontine à Abidjan consultant leurs cotisations sur téléphone"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-[#FF7A00]/10 via-white to-[#00A651]/10 p-8 text-center">
                    <Smartphone className="h-10 w-10 text-[#FF7A00]" aria-hidden="true" />
                    <p className="mt-3 font-display text-lg font-bold text-slate-900">
                      Tontine Pro Côte d’Ivoire
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Suivi clair des cotisations et des bénéficiaires en FCFA
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3 Advantages */}
        <section id="avantages" className="border-t border-slate-100 bg-slate-50/70 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                Fini les cahiers perdus et les malentendus sur les tours
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Trois outils essentiels pour gérer vos groupes d’épargne avec rigueur et
                transparence.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="font-mono text-sm font-semibold text-[#FF7A00]">01</p>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Suivi des paiements en un tap
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Visualisez instantanément qui a payé et qui reste en attente sur le tour en cours.
                  Marquez chaque cotisation en FCFA en un seul geste.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="font-mono text-sm font-semibold text-[#00A651]">02</p>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Ordre automatique des tours
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Définissez un cycle hebdomadaire ou mensuel. L’application affiche le bénéficiaire
                  du jour, le suivant et la prochaine date d’échéance.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="font-mono text-sm font-semibold text-[#FF7A00]">03</p>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Rappels WhatsApp &amp; Export PDF
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Relancez les retardataires par WhatsApp en un clic et exportez un relevé PDF clair
                  pour vos assemblées ou coopératives.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Ivory Coast Mobile Money Section */}
        <section id="mobile-money" className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-stretch gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="h-full min-h-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {!payImgFailed ? (
                    <img
                      src="/src/assets/images/mobile_payment_ivory_coast_1794915028780.jpg"
                      alt="Paiement Mobile Money simple sur smartphone en Côte d’Ivoire"
                      referrerPolicy="no-referrer"
                      onError={() => setPayImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-[240px] items-center justify-center bg-slate-100 p-8 text-center text-sm text-slate-600">
                      Paiement Mobile Money Côte d’Ivoire
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-semibold text-[#FF7A00]">
                  Adapté au marché ivoirien
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                  Activez votre compte Premium avec vos moyens de paiement locaux
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Pas besoin de carte bancaire internationale. Passez au forfait Premium ou Premium
                  Pro directement avec votre numéro ivoirien à 10 chiffres.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="font-display text-base font-bold text-[#1BA8F0]">Wave</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Validation rapide depuis votre numéro Wave
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="font-display text-base font-bold text-[#FF7A00]">Orange Money</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Paiement direct par numéro Orange Money CI
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="font-display text-base font-bold text-slate-900">MTN MoMo</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Confirmation instantanée avec MTN Mobile Money
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="tarifs" className="border-t border-slate-100 bg-slate-50/70 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Des tarifs simples en FCFA
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Commencez gratuitement, puis évoluez selon la taille de vos groupes.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {/* Free Plan */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {PLAN_DETAILS.free.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{PLAN_DETAILS.free.subtitle}</p>
                  <p className="mt-5 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {formatFcfa(0)}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>1 tontine active</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Maximum 10 membres</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Suivi des paiements et ordre des tours</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanClick('free')}
                  className="mt-8 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  Commencer gratuitement
                </button>
              </div>

              {/* Premium Plan */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#FF7A00] bg-white p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {PLAN_DETAILS.premium.name}
                    </h3>
                    <span className="text-xs font-semibold text-[#FF7A00]">Populaire</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{PLAN_DETAILS.premium.subtitle}</p>
                  <p className="mt-5 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {formatFcfa(PLAN_DETAILS.premium.priceFcfa)}
                    <span className="font-sans text-sm font-normal text-slate-500"> / mois</span>
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Tontines illimitées</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Membres illimités par tontine</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Rappels automatiques WhatsApp en 1 clic</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanClick('premium')}
                  className="mt-8 min-h-[44px] w-full rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E66E00] whitespace-nowrap"
                >
                  Passer Premium
                </button>
              </div>

              {/* Premium Plus Plan */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {PLAN_DETAILS.premium_plus.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {PLAN_DETAILS.premium_plus.subtitle}
                  </p>
                  <p className="mt-5 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {formatFcfa(PLAN_DETAILS.premium_plus.priceFcfa)}
                    <span className="font-sans text-sm font-normal text-slate-500"> / mois</span>
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Tout le forfait Premium inclus</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Export PDF complet des cotisations</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#00A651] shrink-0" aria-hidden="true" />
                      <span>Support prioritaire dédié à Abidjan</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanClick('premium_plus')}
                  className="mt-8 min-h-[44px] w-full rounded-xl bg-[#00A651] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#008F45] whitespace-nowrap"
                >
                  Passer Premium Pro
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <p className="font-display font-bold text-slate-900">
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </p>
          <p>Côte d’Ivoire · Gestion de tontines et cotisations en FCFA</p>
        </div>
      </footer>
    </div>
  );
}
