import { useCallback, useEffect, useState } from 'react';
import { AppShell, type AppView } from './components/AppShell';
import { AuthPage } from './components/AuthPage';
import { CreateTontineView } from './components/CreateTontineView';
import { DashboardView } from './components/DashboardView';
import { LandingPage } from './components/LandingPage';
import { ProfileView } from './components/ProfileView';
import { SubscriptionPaymentView } from './components/SubscriptionPaymentView';
import { TontineDetailsView } from './components/TontineDetailsView';
import { api, getStoredToken, setStoredToken } from './lib/api';
import type { TontineSummary, User } from './types';

type TopRoute = 'landing' | 'auth' | 'app';

export default function App() {
  const [route, setRoute] = useState<TopRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [pendingUpgradePlan, setPendingUpgradePlan] = useState<
    'premium' | 'premium_plus' | undefined
  >(undefined);

  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const [appView, setAppView] = useState<AppView>('dashboard');
  const [tontines, setTontines] = useState<TontineSummary[]>([]);
  const [loadingTontines, setLoadingTontines] = useState(false);
  const [selectedTontineId, setSelectedTontineId] = useState<string | null>(null);

  const refreshTontines = useCallback(async () => {
    setLoadingTontines(true);
    try {
      const res = await api.listTontines();
      setTontines(res.tontines);
    } catch {
      // ignore transient list failure
    } finally {
      setLoadingTontines(false);
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBootstrapping(false);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        setRoute('app');
        return refreshTontines();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        setBootstrapping(false);
      });
  }, [refreshTontines]);

  const handleAuthSuccess = (loggedUser: User) => {
    setUser(loggedUser);
    setRoute('app');
    refreshTontines();
    if (pendingUpgradePlan) {
      setAppView('subscription');
    } else {
      setAppView('dashboard');
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setTontines([]);
    setSelectedTontineId(null);
    setPendingUpgradePlan(undefined);
    setRoute('landing');
  };

  const handleTontineUpdated = (updated: TontineSummary) => {
    setTontines((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleTontineCreated = (created: TontineSummary) => {
    setTontines((prev) => [created, ...prev]);
    setSelectedTontineId(created.id);
    setAppView('details');
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <p className="font-display text-xl font-extrabold text-slate-900">
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </p>
          <p className="mt-2 text-sm text-slate-500">Chargement...</p>
        </div>
      </div>
    );
  }

  if (route === 'landing') {
    return (
      <LandingPage
        currentUser={user}
        onGoAuth={(mode, targetPlan) => {
          setAuthMode(mode);
          setPendingUpgradePlan(targetPlan);
          setRoute('auth');
        }}
        onGoDashboard={() => {
          setAppView('dashboard');
          setRoute('app');
        }}
        onSelectPlan={(plan) => {
          setPendingUpgradePlan(plan);
          setAppView('subscription');
          setRoute('app');
        }}
      />
    );
  }

  if (route === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBack={() => setRoute('landing')}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  if (!user) {
    return (
      <AuthPage
        initialMode="login"
        onBack={() => setRoute('landing')}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  const activeTontine = tontines.find((t) => t.id === selectedTontineId) ?? null;

  return (
    <AppShell
      user={user}
      activeView={appView}
      onNavigate={(view) => {
        if (view !== 'details') setSelectedTontineId(null);
        setAppView(view);
      }}
      onLogout={handleLogout}
      onGoLanding={() => setRoute('landing')}
    >
      {appView === 'dashboard' && (
        <DashboardView
          user={user}
          tontines={tontines}
          loading={loadingTontines}
          onOpenTontine={(id) => {
            setSelectedTontineId(id);
            setAppView('details');
          }}
          onCreateTontine={() => setAppView('create')}
          onGoPremium={() => {
            setPendingUpgradePlan('premium');
            setAppView('subscription');
          }}
        />
      )}

      {appView === 'create' && (
        <CreateTontineView
          user={user}
          existingCount={tontines.length}
          onCancel={() => setAppView('dashboard')}
          onCreated={handleTontineCreated}
          onGoPremium={() => {
            setPendingUpgradePlan('premium');
            setAppView('subscription');
          }}
        />
      )}

      {appView === 'details' && activeTontine && (
        <TontineDetailsView
          user={user}
          tontine={activeTontine}
          onBack={() => {
            setSelectedTontineId(null);
            setAppView('dashboard');
          }}
          onUpdated={handleTontineUpdated}
          onGoPremium={() => {
            setPendingUpgradePlan(user.plan === 'premium' ? 'premium_plus' : 'premium');
            setAppView('subscription');
          }}
        />
      )}

      {appView === 'details' && !activeTontine && (
        <DashboardView
          user={user}
          tontines={tontines}
          loading={loadingTontines}
          onOpenTontine={(id) => {
            setSelectedTontineId(id);
            setAppView('details');
          }}
          onCreateTontine={() => setAppView('create')}
          onGoPremium={() => {
            setPendingUpgradePlan('premium');
            setAppView('subscription');
          }}
        />
      )}

      {appView === 'subscription' && (
        <SubscriptionPaymentView
          user={user}
          initialPlan={pendingUpgradePlan || 'premium'}
          onBack={() => {
            setPendingUpgradePlan(undefined);
            setAppView('dashboard');
          }}
          onUpgraded={(updatedUser) => {
            setUser(updatedUser);
          }}
        />
      )}

      {appView === 'profile' && (
        <ProfileView
          user={user}
          onGoPremium={() => {
            setPendingUpgradePlan(user.plan === 'premium' ? 'premium_plus' : 'premium');
            setAppView('subscription');
          }}
          onLogout={handleLogout}
        />
      )}
    </AppShell>
  );
}
