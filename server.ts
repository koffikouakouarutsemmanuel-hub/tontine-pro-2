import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import type {
  CycleType,
  HistoryEntry,
  PaymentOperator,
  PlanTier,
  SubscriptionTransaction,
  Tontine,
  TontineMember,
  TontineSummary,
  User,
} from './src/types.ts';

dotenv.config();

interface StoredUser extends User {
  passwordHash: string;
  passwordSalt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  tontines: Tontine[];
  transactions: SubscriptionTransaction[];
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'tontine-db.json');
const TOKEN_SECRET = process.env.SESSION_SECRET || 'tontine-pro-ci-secret-key-2026';

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash, salt: usedSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hash, 'hex'));
}

function createToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof parsed.uid === 'string' ? parsed.uid : null;
  } catch {
    return null;
  }
}

export function normalizeCiPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('225') && digits.length >= 13) {
    return digits.slice(3, 13);
  }
  return digits.slice(0, 10);
}

function computeNextDate(baseIso: string, cycle: CycleType, turnsToAdd: number): string {
  const date = new Date(baseIso + 'T00:00:00Z');
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    return fallback.toISOString().slice(0, 10);
  }
  if (cycle === 'weekly') {
    date.setUTCDate(date.getUTCDate() + turnsToAdd * 7);
  } else {
    date.setUTCMonth(date.getUTCMonth() + turnsToAdd);
  }
  return date.toISOString().slice(0, 10);
}

const VALID_OPERATORS: PaymentOperator[] = ['wave', 'orange_money', 'mtn_momo'];

const OPERATOR_LABELS: Record<PaymentOperator, string> = {
  wave: 'Wave',
  orange_money: 'Orange Money',
  mtn_momo: 'MTN MoMo',
};

function sanitizeOperator(raw: unknown, fallback: PaymentOperator = 'wave'): PaymentOperator {
  return typeof raw === 'string' && VALID_OPERATORS.includes(raw as PaymentOperator)
    ? (raw as PaymentOperator)
    : fallback;
}

function createOperatorRef(operator: PaymentOperator): string {
  const prefixMap: Record<PaymentOperator, string> = {
    wave: 'WV',
    orange_money: 'OM',
    mtn_momo: 'MTN',
  };
  return `CI-${prefixMap[operator]}-${Math.floor(100000 + Math.random() * 900000)}`;
}

function createSeedDatabase(): DatabaseSchema {
  const { hash, salt } = hashPassword('123456');
  const demoUserId = 'usr_demo_awa';
  const now = new Date().toISOString();
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = computeNextDate(today, 'weekly', 1);

  const members: TontineMember[] = [
    {
      id: 'mem_1',
      name: 'Awa Koné',
      phone: '0708123456',
      turnOrder: 1,
      preferredOperator: 'wave',
      hasPaidCurrentTurn: true,
      paidAt: now,
      lastPaymentOperator: 'wave',
      lastPaymentRef: 'CI-WV-418290',
      addedAt: now,
    },
    {
      id: 'mem_2',
      name: 'Kouassi Yao',
      phone: '0544219870',
      turnOrder: 2,
      preferredOperator: 'mtn_momo',
      hasPaidCurrentTurn: true,
      paidAt: now,
      lastPaymentOperator: 'mtn_momo',
      lastPaymentRef: 'CI-MTN-752104',
      addedAt: now,
    },
    {
      id: 'mem_3',
      name: 'Mariam Traoré',
      phone: '0102334455',
      turnOrder: 3,
      preferredOperator: 'orange_money',
      hasPaidCurrentTurn: false,
      addedAt: now,
    },
    {
      id: 'mem_4',
      name: 'Jean-Marc Bamba',
      phone: '0759881122',
      turnOrder: 4,
      preferredOperator: 'orange_money',
      hasPaidCurrentTurn: true,
      paidAt: now,
      lastPaymentOperator: 'orange_money',
      lastPaymentRef: 'CI-OM-639182',
      addedAt: now,
    },
    {
      id: 'mem_5',
      name: 'Fatoumata Diabaté',
      phone: '0567901234',
      turnOrder: 5,
      preferredOperator: 'wave',
      hasPaidCurrentTurn: false,
      addedAt: now,
    },
  ];

  const demoTontine: Tontine = {
    id: 'ton_adjame_commerce',
    ownerId: demoUserId,
    name: 'Tontine Marché d’Adjamé',
    amount: 25000,
    cycle: 'weekly',
    maxMembers: 8,
    startDate: today,
    nextPaymentDate: nextWeek,
    autoTurnOrder: true,
    currentTurn: 2,
    members,
    totalCollectedAllTime: 200000,
    createdAt: now,
    history: [
      {
        id: 'his_4',
        type: 'payment',
        turn: 2,
        memberId: 'mem_4',
        memberName: 'Jean-Marc Bamba',
        amount: 25000,
        operator: 'orange_money',
        reference: 'CI-OM-639182',
        note: 'Cotisation du tour 2 payée via Orange Money · CI-OM-639182',
        createdAt: now,
      },
      {
        id: 'his_3',
        type: 'payment',
        turn: 2,
        memberId: 'mem_2',
        memberName: 'Kouassi Yao',
        amount: 25000,
        operator: 'mtn_momo',
        reference: 'CI-MTN-752104',
        note: 'Cotisation du tour 2 payée via MTN MoMo · CI-MTN-752104',
        createdAt: now,
      },
      {
        id: 'his_2',
        type: 'payout',
        turn: 1,
        memberId: 'mem_1',
        memberName: 'Awa Koné',
        amount: 125000,
        operator: 'wave',
        reference: 'CI-WV-109384',
        note: 'Tour 1 payé à Awa Koné via Wave · CI-WV-109384',
        createdAt: now,
      },
      {
        id: 'his_1',
        type: 'tontine_created',
        turn: 1,
        memberName: 'Awa Koné',
        amount: 0,
        note: 'Création de la tontine (25 000 FCFA / semaine)',
        createdAt: now,
      },
    ],
  };

  return {
    users: [
      {
        id: demoUserId,
        name: 'Awa Koné',
        phone: '0708123456',
        plan: 'free',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: now,
      },
    ],
    tontines: [demoTontine],
    transactions: [],
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function sanitizeUser(user: StoredUser): User {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    plan: user.plan,
    planUpdatedAt: user.planUpdatedAt,
    createdAt: user.createdAt,
  };
}

function summarizeTontine(tontine: Tontine): TontineSummary {
  const ordered = [...tontine.members].sort((a, b) => a.turnOrder - b.turnOrder);
  const memberCount = ordered.length;
  let currentReceiver: TontineMember | null = null;
  let nextReceiver: TontineMember | null = null;

  if (memberCount > 0) {
    const currentIdx = (tontine.currentTurn - 1) % memberCount;
    const nextIdx = tontine.currentTurn % memberCount;
    currentReceiver = ordered[currentIdx] ?? null;
    nextReceiver = ordered[nextIdx] ?? null;
  }

  const paidCount = ordered.filter((m) => m.hasPaidCurrentTurn).length;
  const currentTurnCollected = paidCount * tontine.amount;
  const expectedTurnTotal = memberCount * tontine.amount;

  return {
    ...tontine,
    members: ordered,
    currentReceiver,
    nextReceiver,
    paidCount,
    currentTurnCollected,
    expectedTurnTotal,
  };
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Jeton invalide. Veuillez vous reconnecter.' });
    return;
  }
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) {
    res.status(401).json({ error: 'Compte introuvable.' });
    return;
  }
  req.user = found;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Initialize DB on startup
  readDb();

  // Auth routes
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { name, phone, password } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanPhone = normalizeCiPhone(typeof phone === 'string' ? phone : '');
    const cleanPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Veuillez entrer votre nom complet.' });
      return;
    }
    if (cleanPhone.length < 8) {
      res.status(400).json({ error: 'Veuillez entrer un numéro ivoirien valide (ex: 07 08 12 34 56).' });
      return;
    }
    if (cleanPassword.length < 4) {
      res.status(400).json({ error: 'Le mot de passe doit contenir au moins 4 caractères.' });
      return;
    }

    const db = readDb();
    const existing = db.users.find((u) => u.phone === cleanPhone);
    if (existing) {
      res.status(409).json({ error: 'Ce numéro de téléphone possède déjà un compte.' });
      return;
    }

    const { hash, salt } = hashPassword(cleanPassword);
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      phone: cleanPhone,
      plan: 'free',
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDb(db);

    const token = createToken(newUser.id);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { phone, password } = req.body ?? {};
    const cleanPhone = normalizeCiPhone(typeof phone === 'string' ? phone : '');
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanPhone || !cleanPassword) {
      res.status(400).json({ error: 'Numéro de téléphone et mot de passe requis.' });
      return;
    }

    const db = readDb();
    const user = db.users.find((u) => u.phone === cleanPhone);
    if (!user || !verifyPassword(cleanPassword, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Numéro ou mot de passe incorrect.' });
      return;
    }

    const token = createToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.user!) });
  });

  // Tontine routes
  app.get('/api/tontines', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const list = db.tontines
      .filter((t) => t.ownerId === req.user!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(summarizeTontine);
    res.json({ tontines: list });
  });

  app.post('/api/tontines', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = readDb();
    const userTontines = db.tontines.filter((t) => t.ownerId === user.id);

    if (user.plan === 'free' && userTontines.length >= 1) {
      res.status(403).json({
        code: 'PLAN_LIMIT_TONTINES',
        error: 'Le plan Gratuit est limité à 1 tontine. Passez Premium pour créer des tontines illimitées.',
      });
      return;
    }

    const { name, amount, cycle, maxMembers, startDate, autoTurnOrder, includeCreator } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const numericAmount = Number(amount);
    const cleanCycle: CycleType = cycle === 'monthly' ? 'monthly' : 'weekly';
    const numericMax = Number(maxMembers);
    const cleanStart = typeof startDate === 'string' && startDate ? startDate : new Date().toISOString().slice(0, 10);
    const useAutoOrder = autoTurnOrder !== false;

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Veuillez donner un nom à votre tontine.' });
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 500) {
      res.status(400).json({ error: 'Le montant doit être d’au moins 500 FCFA.' });
      return;
    }
    if (!Number.isFinite(numericMax) || numericMax < 2 || numericMax > 200) {
      res.status(400).json({ error: 'Le nombre de membres doit être compris entre 2 et 200.' });
      return;
    }
    if (user.plan === 'free' && numericMax > 10) {
      res.status(403).json({
        code: 'PLAN_LIMIT_MEMBERS',
        error: 'Le plan Gratuit autorise 10 membres maximum. Passez Premium pour des membres illimités.',
      });
      return;
    }

    const now = new Date().toISOString();
    const members: TontineMember[] = [];
    if (includeCreator !== false) {
      members.push({
        id: `mem_${crypto.randomUUID().slice(0, 8)}`,
        name: user.name,
        phone: user.phone,
        turnOrder: 1,
        hasPaidCurrentTurn: false,
        addedAt: now,
      });
    }

    const newTontine: Tontine = {
      id: `ton_${crypto.randomUUID().slice(0, 8)}`,
      ownerId: user.id,
      name: cleanName,
      amount: Math.round(numericAmount),
      cycle: cleanCycle,
      maxMembers: Math.round(numericMax),
      startDate: cleanStart,
      nextPaymentDate: computeNextDate(cleanStart, cleanCycle, 1),
      autoTurnOrder: useAutoOrder,
      currentTurn: 1,
      members,
      totalCollectedAllTime: 0,
      createdAt: now,
      history: [
        {
          id: `his_${crypto.randomUUID().slice(0, 8)}`,
          type: 'tontine_created',
          turn: 1,
          memberName: user.name,
          amount: 0,
          note: `Tontine créée (${Math.round(numericAmount).toLocaleString('fr-FR')} FCFA / ${cleanCycle === 'weekly' ? 'semaine' : 'mois'})`,
          createdAt: now,
        },
      ],
    };

    db.tontines.push(newTontine);
    writeDb(db);

    res.status(201).json({ tontine: summarizeTontine(newTontine) });
  });

  app.get('/api/tontines/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }
    res.json({ tontine: summarizeTontine(tontine) });
  });

  app.post('/api/tontines/:id/members', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === user.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }

    if (user.plan === 'free' && tontine.members.length >= 10) {
      res.status(403).json({
        code: 'PLAN_LIMIT_MEMBERS',
        error: 'Limite de 10 membres atteinte sur le plan Gratuit. Passez Premium pour ajouter plus de membres.',
      });
      return;
    }

    if (tontine.members.length >= tontine.maxMembers) {
      res.status(400).json({
        error: `Cette tontine a déjà atteint sa capacité maximale de ${tontine.maxMembers} membres.`,
      });
      return;
    }

    const { name, phone, preferredOperator } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanPhone = normalizeCiPhone(typeof phone === 'string' ? phone : '');
    const cleanOperator = sanitizeOperator(preferredOperator, 'wave');

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Veuillez entrer le nom du membre.' });
      return;
    }
    if (cleanPhone.length < 8) {
      res.status(400).json({ error: 'Veuillez entrer un numéro de téléphone valide.' });
      return;
    }

    const nextOrder = tontine.members.length > 0
      ? Math.max(...tontine.members.map((m) => m.turnOrder)) + 1
      : 1;

    const now = new Date().toISOString();
    const newMember: TontineMember = {
      id: `mem_${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      phone: cleanPhone,
      turnOrder: nextOrder,
      preferredOperator: cleanOperator,
      hasPaidCurrentTurn: false,
      addedAt: now,
    };

    tontine.members.push(newMember);

    tontine.history.unshift({
      id: `his_${crypto.randomUUID().slice(0, 8)}`,
      type: 'member_added',
      turn: tontine.currentTurn,
      memberId: newMember.id,
      memberName: newMember.name,
      amount: 0,
      operator: cleanOperator,
      note: `${newMember.name} ajouté(e) au tour n°${newMember.turnOrder} (${OPERATOR_LABELS[cleanOperator]})`,
      createdAt: now,
    });

    writeDb(db);
    res.status(201).json({ tontine: summarizeTontine(tontine), member: newMember });
  });

  app.post('/api/tontines/:id/shuffle-order', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }
    const indices = tontine.members.map((_, idx) => idx + 1);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    tontine.members.forEach((member, idx) => {
      member.turnOrder = indices[idx];
    });
    writeDb(db);
    res.json({ tontine: summarizeTontine(tontine) });
  });

  app.delete('/api/tontines/:id/members/:memberId', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }
    const exists = tontine.members.some((m) => m.id === req.params.memberId);
    if (!exists) {
      res.status(404).json({ error: 'Membre introuvable.' });
      return;
    }
    tontine.members = tontine.members
      .filter((m) => m.id !== req.params.memberId)
      .sort((a, b) => a.turnOrder - b.turnOrder)
      .map((m, idx) => ({ ...m, turnOrder: idx + 1 }));

    writeDb(db);
    res.json({ tontine: summarizeTontine(tontine) });
  });

  app.post('/api/tontines/:id/payments', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }
    const { memberId, paid, operator, phoneNumber } = req.body ?? {};
    const member = tontine.members.find((m) => m.id === memberId);
    if (!member) {
      res.status(404).json({ error: 'Membre introuvable.' });
      return;
    }

    const markPaid = paid !== false;
    const now = new Date().toISOString();

    if (markPaid && !member.hasPaidCurrentTurn) {
      const usedOperator = sanitizeOperator(operator, member.preferredOperator || 'wave');
      const usedPhone = normalizeCiPhone(
        typeof phoneNumber === 'string' && phoneNumber.trim() ? phoneNumber : member.phone,
      );
      if (usedPhone.length < 8) {
        res.status(400).json({ error: 'Numéro Mobile Money invalide (10 chiffres requis).' });
        return;
      }
      const ref = createOperatorRef(usedOperator);

      member.hasPaidCurrentTurn = true;
      member.paidAt = now;
      member.preferredOperator = usedOperator;
      member.lastPaymentOperator = usedOperator;
      member.lastPaymentRef = ref;
      tontine.totalCollectedAllTime += tontine.amount;

      const entry: HistoryEntry = {
        id: `his_${crypto.randomUUID().slice(0, 8)}`,
        type: 'payment',
        turn: tontine.currentTurn,
        memberId: member.id,
        memberName: member.name,
        amount: tontine.amount,
        operator: usedOperator,
        reference: ref,
        note: `Cotisation du tour ${tontine.currentTurn} payée via ${OPERATOR_LABELS[usedOperator]} · ${ref}`,
        createdAt: now,
      };
      tontine.history.unshift(entry);
    } else if (!markPaid && member.hasPaidCurrentTurn) {
      member.hasPaidCurrentTurn = false;
      member.paidAt = undefined;
      member.lastPaymentOperator = undefined;
      member.lastPaymentRef = undefined;
      tontine.totalCollectedAllTime = Math.max(0, tontine.totalCollectedAllTime - tontine.amount);
    }

    writeDb(db);
    res.json({ tontine: summarizeTontine(tontine) });
  });

  app.post('/api/tontines/:id/next-turn', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const tontine = db.tontines.find((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (!tontine) {
      res.status(404).json({ error: 'Tontine introuvable.' });
      return;
    }
    if (tontine.members.length === 0) {
      res.status(400).json({ error: 'Ajoutez au moins un membre avant de passer au tour suivant.' });
      return;
    }

    const { operator, phoneNumber } = req.body ?? {};
    const summary = summarizeTontine(tontine);
    const now = new Date().toISOString();
    const receiverName = summary.currentReceiver?.name || 'Bénéficiaire';
    const usedOperator = sanitizeOperator(
      operator,
      summary.currentReceiver?.preferredOperator || 'wave',
    );
    const usedPhone = normalizeCiPhone(
      typeof phoneNumber === 'string' && phoneNumber.trim()
        ? phoneNumber
        : summary.currentReceiver?.phone || '',
    );
    if (usedPhone.length < 8) {
      res.status(400).json({ error: 'Numéro Mobile Money du bénéficiaire invalide.' });
      return;
    }
    const ref = createOperatorRef(usedOperator);

    tontine.history.unshift({
      id: `his_${crypto.randomUUID().slice(0, 8)}`,
      type: 'payout',
      turn: tontine.currentTurn,
      memberId: summary.currentReceiver?.id,
      memberName: receiverName,
      amount: summary.currentTurnCollected,
      operator: usedOperator,
      reference: ref,
      note: `Tour ${tontine.currentTurn} payé à ${receiverName} via ${OPERATOR_LABELS[usedOperator]} (${usedPhone}) · ${ref}`,
      createdAt: now,
    });

    tontine.currentTurn += 1;
    tontine.nextPaymentDate = computeNextDate(tontine.nextPaymentDate, tontine.cycle, 1);
    tontine.members.forEach((m) => {
      m.hasPaidCurrentTurn = false;
      m.paidAt = undefined;
      m.lastPaymentOperator = undefined;
      m.lastPaymentRef = undefined;
    });

    writeDb(db);
    res.json({ tontine: summarizeTontine(tontine) });
  });

  // Subscription & Ivory Coast Mobile Money checkout
  app.post('/api/subscription/checkout', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { plan, operator, phoneNumber } = req.body ?? {};

    const cleanPlan: 'premium' | 'premium_plus' = plan === 'premium_plus' ? 'premium_plus' : 'premium';
    const validOperators: PaymentOperator[] = ['wave', 'orange_money', 'mtn_momo'];
    if (!validOperators.includes(operator)) {
      res.status(400).json({ error: 'Veuillez choisir Wave, Orange Money ou MTN MoMo.' });
      return;
    }

    const cleanPhone = normalizeCiPhone(typeof phoneNumber === 'string' ? phoneNumber : '');
    if (cleanPhone.length < 8) {
      res.status(400).json({ error: 'Veuillez entrer un numéro Mobile Money ivoirien valide (10 chiffres).' });
      return;
    }

    const amount = cleanPlan === 'premium_plus' ? 2000 : 1500;
    const prefixMap: Record<PaymentOperator, string> = {
      wave: 'WV',
      orange_money: 'OM',
      mtn_momo: 'MTN',
    };
    const reference = `CI-${prefixMap[operator as PaymentOperator]}-${Math.floor(100000 + Math.random() * 900000)}`;

    const tx: SubscriptionTransaction = {
      id: `tx_${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      plan: cleanPlan,
      amount,
      operator: operator as PaymentOperator,
      phoneNumber: cleanPhone,
      reference,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const db = readDb();
    db.transactions.push(tx);
    writeDb(db);

    res.status(201).json({ transaction: tx });
  });

  app.post('/api/subscription/verify', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { transactionId } = req.body ?? {};
    const db = readDb();
    const tx = db.transactions.find((t) => t.id === transactionId && t.userId === user.id);

    if (!tx) {
      res.status(404).json({ error: 'Transaction introuvable.' });
      return;
    }

    const now = new Date().toISOString();
    tx.status = 'completed';
    tx.verifiedAt = now;

    const storedUser = db.users.find((u) => u.id === user.id);
    if (storedUser) {
      storedUser.plan = tx.plan as PlanTier;
      storedUser.planUpdatedAt = now;
    }

    writeDb(db);
    res.json({
      transaction: tx,
      user: storedUser ? sanitizeUser(storedUser) : sanitizeUser(user),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tontine Pro server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
