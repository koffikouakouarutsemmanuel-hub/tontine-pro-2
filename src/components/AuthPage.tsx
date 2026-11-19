import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { api, ApiError, setStoredToken } from '../lib/api';
import type { User } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onBack: () => void;
  onSuccess: (user: User) => void;
}

export function AuthPage({ initialMode, onBack, onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await api.register({ name, phone, password });
        setStoredToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.login({ phone, password });
        setStoredToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Impossible de joindre le serveur.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ phone: '0708123456', password: '123456' });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erreur de connexion démo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Accueil</span>
          </button>
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
            Tontine <span className="text-[#FF7A00]">Pro</span>
          </span>
          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Créer un compte
            </button>
          </div>

          <h1 className="mt-6 font-display text-2xl font-bold text-slate-900">
            {mode === 'register' ? 'Créer votre compte' : 'Connexion à votre espace'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {mode === 'register'
              ? 'Démarrez gratuitement avec votre numéro de téléphone ivoirien.'
              : 'Retrouvez vos tontines et vos échéances en FCFA.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700">
                  Nom complet
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Kouadio Jean-Luc"
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-phone" className="block text-sm font-medium text-slate-700">
                Téléphone (Côte d’Ivoire)
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/20">
                <span className="border-r border-slate-200 px-3 py-2.5 font-mono text-sm font-semibold text-slate-600">
                  +225
                </span>
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07 08 12 34 56"
                  className="w-full min-h-[44px] rounded-r-xl bg-transparent px-3.5 py-2.5 font-mono text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
                Mot de passe
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 caractères"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#FF7A00] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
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

            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-xl bg-[#FF7A00] px-4 py-3 text-base font-semibold text-white transition-colors hover:bg-[#E66E00] disabled:opacity-60"
            >
              {loading
                ? 'Chargement...'
                : mode === 'register'
                  ? 'Créer mon compte'
                  : 'Se connecter'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="min-h-[44px] w-full rounded-xl border border-[#00A651]/40 bg-[#00A651]/5 px-4 py-2.5 text-sm font-semibold text-[#008F45] transition-colors hover:bg-[#00A651]/10"
            >
              Essayer le compte démo (Awa Koné · 07 08 12 34 56)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
