import type {
  CycleType,
  PaymentOperator,
  SubscriptionTransaction,
  TontineSummary,
  User,
} from '../types';

const TOKEN_STORAGE_KEY = 'tontine_pro_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || 'Une erreur est survenue. Veuillez réessayer.',
      res.status,
      data.code,
    );
  }
  return data as T;
}

export const api = {
  register: (payload: { name: string; phone: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { phone: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: User }>('/api/auth/me'),

  listTontines: () => request<{ tontines: TontineSummary[] }>('/api/tontines'),

  getTontine: (id: string) => request<{ tontine: TontineSummary }>(`/api/tontines/${id}`),

  createTontine: (payload: {
    name: string;
    amount: number;
    cycle: CycleType;
    maxMembers: number;
    startDate: string;
    autoTurnOrder: boolean;
    includeCreator: boolean;
  }) =>
    request<{ tontine: TontineSummary }>('/api/tontines', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addMember: (
    tontineId: string,
    payload: { name: string; phone: string; preferredOperator?: PaymentOperator },
  ) =>
    request<{ tontine: TontineSummary }>(`/api/tontines/${tontineId}/members`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  removeMember: (tontineId: string, memberId: string) =>
    request<{ tontine: TontineSummary }>(`/api/tontines/${tontineId}/members/${memberId}`, {
      method: 'DELETE',
    }),

  shuffleOrder: (tontineId: string) =>
    request<{ tontine: TontineSummary }>(`/api/tontines/${tontineId}/shuffle-order`, {
      method: 'POST',
    }),

  markPayment: (
    tontineId: string,
    memberId: string,
    paid: boolean,
    operator?: PaymentOperator,
    phoneNumber?: string,
  ) =>
    request<{ tontine: TontineSummary }>(`/api/tontines/${tontineId}/payments`, {
      method: 'POST',
      body: JSON.stringify({ memberId, paid, operator, phoneNumber }),
    }),

  nextTurn: (tontineId: string, operator?: PaymentOperator, phoneNumber?: string) =>
    request<{ tontine: TontineSummary }>(`/api/tontines/${tontineId}/next-turn`, {
      method: 'POST',
      body: JSON.stringify({ operator, phoneNumber }),
    }),

  checkoutSubscription: (payload: {
    plan: 'premium' | 'premium_plus';
    operator: PaymentOperator;
    phoneNumber: string;
  }) =>
    request<{ transaction: SubscriptionTransaction }>('/api/subscription/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifySubscription: (transactionId: string) =>
    request<{ transaction: SubscriptionTransaction; user: User }>('/api/subscription/verify', {
      method: 'POST',
      body: JSON.stringify({ transactionId }),
    }),
};
