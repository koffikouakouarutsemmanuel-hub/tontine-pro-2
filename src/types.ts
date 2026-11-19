export type PlanTier = 'free' | 'premium' | 'premium_plus';

export type CycleType = 'weekly' | 'monthly';

export type PaymentOperator = 'wave' | 'orange_money' | 'mtn_momo';

export const OPERATOR_LABELS: Record<PaymentOperator, string> = {
  wave: 'Wave',
  orange_money: 'Orange Money',
  mtn_momo: 'MTN MoMo',
};

export interface User {
  id: string;
  name: string;
  phone: string;
  plan: PlanTier;
  planUpdatedAt?: string;
  createdAt: string;
}

export interface TontineMember {
  id: string;
  name: string;
  phone: string;
  turnOrder: number;
  preferredOperator?: PaymentOperator;
  hasPaidCurrentTurn: boolean;
  paidAt?: string;
  lastPaymentOperator?: PaymentOperator;
  lastPaymentRef?: string;
  addedAt: string;
}

export interface HistoryEntry {
  id: string;
  type: 'payment' | 'payout' | 'member_added' | 'tontine_created';
  turn: number;
  memberId?: string;
  memberName: string;
  amount: number;
  operator?: PaymentOperator;
  reference?: string;
  note: string;
  createdAt: string;
}

export interface Tontine {
  id: string;
  ownerId: string;
  name: string;
  amount: number;
  cycle: CycleType;
  maxMembers: number;
  startDate: string;
  nextPaymentDate: string;
  autoTurnOrder: boolean;
  currentTurn: number;
  members: TontineMember[];
  history: HistoryEntry[];
  totalCollectedAllTime: number;
  createdAt: string;
}

export interface TontineSummary extends Tontine {
  currentReceiver: TontineMember | null;
  nextReceiver: TontineMember | null;
  paidCount: number;
  currentTurnCollected: number;
  expectedTurnTotal: number;
}

export interface SubscriptionTransaction {
  id: string;
  userId: string;
  plan: 'premium' | 'premium_plus';
  amount: number;
  operator: PaymentOperator;
  phoneNumber: string;
  reference: string;
  status: 'pending' | 'completed';
  createdAt: string;
  verifiedAt?: string;
}

export const PLAN_DETAILS: Record<
  PlanTier,
  {
    name: string;
    priceFcfa: number;
    maxTontines: number | null;
    maxMembers: number | null;
    whatsappReminders: boolean;
    pdfExport: boolean;
    prioritySupport: boolean;
    subtitle: string;
  }
> = {
  free: {
    name: 'Gratuit',
    priceFcfa: 0,
    maxTontines: 1,
    maxMembers: 10,
    whatsappReminders: false,
    pdfExport: false,
    prioritySupport: false,
    subtitle: 'Pour démarrer une première tontine de quartier ou de famille',
  },
  premium: {
    name: 'Premium',
    priceFcfa: 1500,
    maxTontines: null,
    maxMembers: null,
    whatsappReminders: true,
    pdfExport: false,
    prioritySupport: false,
    subtitle: 'Pour les organisateurs actifs et associations',
  },
  premium_plus: {
    name: 'Premium Pro',
    priceFcfa: 2000,
    maxTontines: null,
    maxMembers: null,
    whatsappReminders: true,
    pdfExport: true,
    prioritySupport: true,
    subtitle: 'Pour les tontines d’entreprise, marchés et coopératives',
  },
};
