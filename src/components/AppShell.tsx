import type { ReactNode } from 'react';
import { CreditCard, Home, LogOut, PlusCircle, User as UserIcon } from 'lucide-react';
import { PLAN_DETAILS, type User } from '../types';
import { formatCiPhone } from '../lib/format';

export type AppView = 'dashboard' | 'create' | 'details' | 'subscription' | 'profile';

interface AppShellProps {
  user: User;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  onGoLanding: () => void;
  children: ReactNode;
}

export function AppShell({
  user,
  activeView,
  onNavigate,
  onLogout,
  onGoLanding,
  children,
}: AppShellProps) {
  const planName = PLAN_DETAILS[user.plan].name;

  const navItems: { id: AppView; label: string; icon: typeof Home }[] = [
    { id: 'dashboard', label: 'Accueil', icon: Home },
    { id: 'create', label: 'Créer', icon: PlusCircle },
    { id: 'subscription', label: 'Premium', icon: CreditCard },
    { id: 'profile', label: 'Profil', icon: UserIcon },
  ];

  const isNavActive = (id: AppView) => {
    if (id === 'dashboard' && activeView === 'details') return true;
    return activeView === id;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:justify-between border-r border-slate-200 bg-white p-5">
        <div>
          <button
            type="button"
            onClick={onGoLanding}
            className="text-left font-display text-xl font-extrabold tracking-tight text-slate-900"
          >
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </button>

          <nav className="mt-8 space-y-1.5" aria-label="Navigation principale">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#FF7A00]/10 text-[#FF7A00]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {user.plan === 'free' && (
            <div className="mt-8 rounded-2xl border border-[#FF7A00]/30 bg-[#FF7A00]/5 p-4">
              <p className="font-display text-sm font-bold text-slate-900">Plan Gratuit</p>
              <p className="mt-1 text-xs text-slate-600">
                Débloquez les tontines illimitées et les rappels WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('subscription')}
                className="mt-3 min-h-[40px] w-full rounded-xl bg-[#FF7A00] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E66E00]"
              >
                Passer Premium
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 pt-4">
          <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatCiPhone(user.phone)} · {planName}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Top Header (compact 52px) */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="font-display text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap"
          >
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </button>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className={user.plan === 'free' ? 'text-slate-600' : 'text-[#00A651]'}>
              {planName}
            </span>
            {user.plan === 'free' && (
              <button
                type="button"
                onClick={() => onNavigate('subscription')}
                className="min-h-[36px] rounded-lg bg-[#FF7A00] px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                Passer Premium
              </button>
            )}
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-10">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>

        {/* Mobile Bottom Tab Bar (Thumb Zone) */}
        <nav
          aria-label="Navigation mobile"
          className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#FF7A00]' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
