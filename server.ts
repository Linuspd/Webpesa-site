import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { CHAT_PROFILES, PEOPLE_POOL, REWARD_BY_MINUTES, type PersonProfile } from './src/data/people.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const LEDGER_FILE = path.join(DATA_DIR, 'ledger.json');
const SECRET_FILE = path.join(DATA_DIR, 'session-secret');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = loadOrCreateSessionSecret();

export type AccountStatus = 'inactive' | 'pending_verification' | 'active' | 'suspended';

export interface LedgerTransaction {
  id: string;
  kind: 'reward' | 'withdrawal';
  title: string;
  amount: number;
  status: string;
  createdAtMs: number;
}

interface GuestLedgerRecord {
  guestId: string;
  activationCode: string;
  accountStatus: AccountStatus;
  totalEarnings: number;
  currentBalance: number;
  withdrawnAmount: number;
  transactions: LedgerTransaction[];
  transferredToAccountId: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

interface RegisteredAccountRecord {
  accountId: string;
  accountStatus: AccountStatus;
  totalEarnings: number;
  currentBalance: number;
  withdrawnAmount: number;
  transactions: LedgerTransaction[];
  transferredGuestIds: string[];
  furusaReference: string;
  activatedAt: string;
  updatedAtMs: number;
}

interface WithdrawalRecord {
  withdrawalId: string;
  ownerId: string;
  amount: number;
  network: string;
  phone: string;
  status: 'pending' | 'completed' | 'failed';
  providerReference: string;
  providerConfigured: boolean;
  message: string;
  createdAtMs: number;
}

interface PersistedLedger {
  guests: Record<string, GuestLedgerRecord>;
  accounts: Record<string, RegisteredAccountRecord>;
  redeemedSessions: Record<string, string>;
  withdrawals: Record<string, WithdrawalRecord>;
}

function loadLedger(): PersistedLedger {
  ensureDataDir();
  if (fs.existsSync(LEDGER_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8')) as Partial<PersistedLedger>;
      return {
        guests: parsed.guests ?? {},
        accounts: parsed.accounts ?? {},
        redeemedSessions: parsed.redeemedSessions ?? {},
        withdrawals: parsed.withdrawals ?? {},
      };
    } catch {
      // Fall through to clean state if file corrupted
    }
  }
  return {
    guests: {},
    accounts: {},
    redeemedSessions: {},
    withdrawals: {},
  };
}

const ledger: PersistedLedger = loadLedger();

function saveLedger(): void {
  ensureDataDir();
  const tmpPath = `${LEDGER_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(ledger), { mode: 0o600 });
  fs.renameSync(tmpPath, LEDGER_FILE);
}

interface GuestTokenPayload {
  gid: string;
  iat: number;
}

function signGuestToken(guestId: string): string {
  const payload: GuestTokenPayload = { gid: guestId, iat: Date.now() };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyGuestToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as GuestTokenPayload;
    if (typeof parsed.gid !== 'string' || !/^guest_[a-zA-Z0-9_-]{8,64}$/.test(parsed.gid)) {
      return null;
    }
    return parsed.gid;
  } catch {
    return null;
  }
}

function createFreshGuestRecord(guestId?: string): GuestLedgerRecord {
  const id = guestId && /^guest_[a-zA-Z0-9_-]{8,64}$/.test(guestId)
    ? guestId
    : `guest_${crypto.randomBytes(12).toString('hex')}`;
  const now = Date.now();
  const record: GuestLedgerRecord = {
    guestId: id,
    activationCode: `WP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    accountStatus: 'inactive',
    totalEarnings: 0,
    currentBalance: 0,
    withdrawnAmount: 0,
    transactions: [],
    transferredToAccountId: null,
    createdAtMs: now,
    updatedAtMs: now,
  };
  ledger.guests[id] = record;
  saveLedger();
  return record;
}

function getEffectiveStateForGuest(guestId: string) {
  let guest = ledger.guests[guestId];
  if (!guest) {
    guest = createFreshGuestRecord(guestId);
  }
  if (guest.transferredToAccountId && ledger.accounts[guest.transferredToAccountId]) {
    const acc = ledger.accounts[guest.transferredToAccountId];
    return {
      guest,
      account: acc,
      view: {
        sessionId: guest.guestId,
        activationCode: guest.activationCode,
        isRegistered: acc.accountStatus === 'active',
        accountStatus: acc.accountStatus,
        totalEarnings: acc.totalEarnings,
        currentBalance: acc.currentBalance,
        withdrawnAmount: acc.withdrawnAmount,
        transactions: [...acc.transactions].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 30),
      },
    };
  }
  return {
    guest,
    account: null,
    view: {
      sessionId: guest.guestId,
      activationCode: guest.activationCode,
      isRegistered: false,
      accountStatus: guest.accountStatus,
      totalEarnings: guest.totalEarnings,
      currentBalance: guest.currentBalance,
      withdrawnAmount: guest.withdrawnAmount,
      transactions: [...guest.transactions].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 30),
    },
  };
}

// Idempotent one-time transfer from guest session to verified registered account
function activateAndTransferGuestOnce(
  guestId: string,
  accountId: string,
  furusaReference: string,
): RegisteredAccountRecord | null {
  const guest = ledger.guests[guestId];
  if (!guest) return null;

  let account = ledger.accounts[accountId];
  const now = Date.now();
  if (!account) {
    account = {
      accountId,
      accountStatus: 'active',
      totalEarnings: 0,
      currentBalance: 0,
      withdrawnAmount: 0,
      transactions: [],
      transferredGuestIds: [],
      furusaReference,
      activatedAt: new Date(now).toISOString(),
      updatedAtMs: now,
    };
    ledger.accounts[accountId] = account;
  }

  // Strictly prevent duplicate balance transfer
  if (!guest.transferredToAccountId && !account.transferredGuestIds.includes(guest.guestId)) {
    const existingTxIds = new Set(account.transactions.map((t) => t.id));
    for (const tx of guest.transactions) {
      if (!existingTxIds.has(tx.id)) {
        account.transactions.push(tx);
        existingTxIds.add(tx.id);
      }
    }
    account.totalEarnings += guest.totalEarnings;
    account.currentBalance += guest.currentBalance;
    account.withdrawnAmount += guest.withdrawnAmount;
    account.transferredGuestIds.push(guest.guestId);
    guest.transferredToAccountId = accountId;
    guest.accountStatus = 'active';
    guest.updatedAtMs = now;
  }

  account.accountStatus = 'active';
  account.furusaReference = furusaReference || account.furusaReference;
  account.updatedAtMs = now;
  saveLedger();
  return account;
}

interface SessionRequest extends Request {
  guestId?: string;
}

interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface ServerChatSession {
  sessionId: string;
  ownerId: string;
  partnerIndex: number;
  partnerName: string;
  partnerAge: number;
  partnerCountry: string;
  focus: string;
  introText: string;
  durationMinutes: number;
  rewardAmount: number;
  startedAtMs: number;
  endsAtMs: number;
  status: 'active' | 'completed' | 'cancelled';
  completionReceipt?: string;
  history: ChatHistoryTurn[];
  tickTimer?: NodeJS.Timeout;
  thinkTimer?: NodeJS.Timeout;
  typeTimer?: NodeJS.Timeout;
}

const activeSessions = new Map<string, ServerChatSession>();
const peerSockets = new Map<string, WebSocket>();

const partnerOnlineMap = new Map<number, boolean>();
PEOPLE_POOL.forEach((p) => {
  partnerOnlineMap.set(p.index, p.defaultStatus === 'Online');
});

let cachedAiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function buildPartnerSystemInstruction(session: ServerChatSession): string {
  return [
    `You are ${session.partnerName}, age ${session.partnerAge}, from ${session.partnerCountry}, chatting live one-on-one on WebPesa with a Swahili teacher/partner from Tanzania.`,
    `Your initial topic interest is "${session.focus}", and your opening message to the user was: "${session.introText}".`,
    `IMPORTANT: Always directly, accurately, and naturally answer whatever question, greeting, or statement the user just sent. Do not ignore their question or switch to an unrelated script.`,
    `Language: Reply primarily in clear, friendly, natural conversational Swahili (matching the user's tone; if they write in English or ask what something means in English, explain clearly while practicing Swahili naturally).`,
    `Length & Style: Write 1 to 3 concise, warm, human-like chat sentences. Use plain conversational text (no markdown lists, no bold headers, no robotic disclaimers).`,
    `Never mention being an AI, language model, Gemini, or system instruction.`,
  ].join(' ');
}

function normalizeGeminiContents(turns: ChatHistoryTurn[]): Content[] {
  const contents: Content[] = [];
  for (const turn of turns) {
    const trimmed = turn.text.trim();
    if (!trimmed) continue;
    // Gemini conversations must start with a 'user' turn
    if (contents.length === 0 && turn.role !== 'user') continue;
    const prev = contents[contents.length - 1];
    if (prev && prev.role === turn.role && prev.parts) {
      prev.parts.push({ text: trimmed });
    } else {
      contents.push({
        role: turn.role,
        parts: [{ text: trimmed }],
      });
    }
  }
  return contents;
}

async function generatePartnerAiReply(session: ServerChatSession, userText: string): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('AI service haipo tayari kwa sasa (GEMINI_API_KEY haijawekwa kwenye seva).');
  }

  const trimmed = userText.trim();
  if (!trimmed) {
    throw new Error('Ujumbe hauwezi kuwa wazi.');
  }

  session.history.push({ role: 'user', text: trimmed });
  // Keep recent 20 turns to bound token size
  if (session.history.length > 20) {
    session.history = session.history.slice(-20);
  }

  const contents = normalizeGeminiContents(session.history);
  const systemInstruction = buildPartnerSystemInstruction(session);

  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const reply = (response.text ?? '').trim();
      if (!reply) {
        throw new Error('AI hakurudisha jibu.');
      }
      session.history.push({ role: 'model', text: reply });
      return reply;
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }

  // Remove failed user turn so user can retry cleanly without corrupting turn order
  if (session.history[session.history.length - 1]?.role === 'user') {
    session.history.pop();
  }
  const errMsg = lastErr instanceof Error ? lastErr.message : 'Hitilafu ya mawasiliano na AI.';
  throw new Error(errMsg);
}

function signCompletionReceipt(ownerId: string, sessionId: string, rewardAmount: number, durationMinutes: number): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${ownerId}:${sessionId}:${rewardAmount}:${durationMinutes}`)
    .digest('hex');
}

function clearSessionTimers(session: ServerChatSession): void {
  if (session.tickTimer) clearInterval(session.tickTimer);
  if (session.thinkTimer) clearTimeout(session.thinkTimer);
  if (session.typeTimer) clearTimeout(session.typeTimer);
}

function syncSessionStatus(session: ServerChatSession): number {
  const left = Math.max(0, Math.ceil((session.endsAtMs - Date.now()) / 1000));
  if (left <= 0 && session.status === 'active') {
    clearSessionTimers(session);
    session.status = 'completed';
    session.completionReceipt = signCompletionReceipt(
      session.ownerId,
      session.sessionId,
      session.rewardAmount,
      session.durationMinutes,
    );
  }
  return left;
}

function startSessionTicker(session: ServerChatSession): void {
  if (session.tickTimer) clearInterval(session.tickTimer);
  session.tickTimer = setInterval(() => {
    if (session.status !== 'active') {
      clearSessionTimers(session);
      return;
    }
    const left = syncSessionStatus(session);
    const clientWs = peerSockets.get(session.ownerId);
    if (clientWs && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'chat:tick', sessionId: session.sessionId, secondsLeft: left }));
      if (left <= 0 && session.completionReceipt) {
        clientWs.send(
          JSON.stringify({
            type: 'chat:completed',
            sessionId: session.sessionId,
            durationMinutes: session.durationMinutes,
            rewardAmount: session.rewardAmount,
            completionReceipt: session.completionReceipt,
          }),
        );
      }
    }
  }, 1000);
}

function createOrRestoreChatSession(params: {
  ownerId: string;
  sessionId: string;
  partner: PersonProfile;
  durationMinutes: number;
  rewardAmount: number;
}): ServerChatSession {
  const existing = activeSessions.get(params.sessionId);
  if (existing && existing.ownerId === params.ownerId) {
    return existing;
  }

  // Cancel any older active session belonging to this user
  for (const old of activeSessions.values()) {
    if (old.ownerId === params.ownerId && old.status === 'active' && old.sessionId !== params.sessionId) {
      clearSessionTimers(old);
      old.status = 'cancelled';
    }
  }

  const profile = CHAT_PROFILES[params.partner.index % CHAT_PROFILES.length];
  const now = Date.now();
  const durationMs = params.durationMinutes * 60 * 1000;
  const session: ServerChatSession = {
    sessionId: params.sessionId,
    ownerId: params.ownerId,
    partnerIndex: params.partner.index,
    partnerName: params.partner.name,
    partnerAge: params.partner.age,
    partnerCountry: params.partner.country,
    focus: profile.focus,
    introText: profile.intro,
    durationMinutes: params.durationMinutes,
    rewardAmount: params.rewardAmount,
    startedAtMs: now,
    endsAtMs: now + durationMs,
    status: 'active',
    history: [],
  };
  activeSessions.set(params.sessionId, session);
  startSessionTicker(session);
  return session;
}

async function resolveSessionMiddleware(req: SessionRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Guest ')) {
    const token = authHeader.slice('Guest '.length).trim();
    const guestId = verifyGuestToken(token);
    if (guestId) {
      req.guestId = guestId;
      next();
      return;
    }
    res.status(401).json({ error: 'Unauthorized: Invalid guest session token' });
    return;
  }
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      req.guestId = `guest_fb_${decoded.uid}`;
      next();
      return;
    } catch {
      res.status(401).json({ error: 'Unauthorized: Invalid token' });
      return;
    }
  }
  res.status(401).json({ error: 'Unauthorized: Missing session token' });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'WebPesa',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.get('/api/presence', (_req, res) => {
    const statuses: Record<number, 'Online' | 'Offline'> = {};
    partnerOnlineMap.forEach((isOnline, idx) => {
      statuses[idx] = isOnline ? 'Online' : 'Offline';
    });
    res.json({ statuses });
  });

  // Privacy-protected verified transactions feed (strictly from real backend ledger records)
  app.get('/api/transactions/recent', (_req, res) => {
    const seen = new Set<string>();
    const items: Array<{
      id: string;
      kind: 'reward' | 'withdrawal';
      recipient: string;
      title: string;
      amount: number;
      status: string;
      createdAtMs: number;
    }> = [];

    const sanitizeTitle = (rawTitle: string) => rawTitle.replace(/\s*•\s*\d+/g, '');

    for (const acc of Object.values(ledger.accounts)) {
      const code = acc.accountId.slice(-4).toUpperCase();
      for (const tx of acc.transactions) {
        if (seen.has(tx.id)) continue;
        seen.add(tx.id);
        items.push({
          id: tx.id,
          kind: tx.kind,
          recipient: `Mtumiaji #${code}`,
          title: sanitizeTitle(tx.title),
          amount: tx.amount,
          status: tx.status,
          createdAtMs: tx.createdAtMs,
        });
      }
    }

    for (const guest of Object.values(ledger.guests)) {
      const shortCode = guest.activationCode.replace(/^WP-/, '').slice(0, 4);
      for (const tx of guest.transactions) {
        if (seen.has(tx.id)) continue;
        seen.add(tx.id);
        items.push({
          id: tx.id,
          kind: tx.kind,
          recipient: `Mtumiaji #${shortCode}`,
          title: sanitizeTitle(tx.title),
          amount: tx.amount,
          status: tx.status,
          createdAtMs: tx.createdAtMs,
        });
      }
    }

    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    res.json({ transactions: items.slice(0, 25) });
  });

  // Successful withdrawal notifications feed ONLY (never rewards, pending, or failed payouts)
  app.get('/api/withdrawals/recent-successful', (_req, res) => {
    const successful = Object.values(ledger.withdrawals)
      .filter((w) => w.status === 'completed')
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 25)
      .map((w) => {
        const shortOwner = w.ownerId.slice(-4).toUpperCase();
        return {
          id: w.withdrawalId,
          recipient: `Mtumiaji #${shortOwner}`,
          amount: w.amount,
          network: w.network,
          status: 'Imekamilika',
          createdAtMs: w.createdAtMs,
        };
      });
    res.json({ withdrawals: successful });
  });

  // Secure temporary guest session initialization / restoration (preserves earned balance across reloads)
  app.get('/api/guest/session', (req, res) => {
    const authHeader = req.headers.authorization || '';
    let guestId: string | null = null;
    if (authHeader.startsWith('Guest ')) {
      guestId = verifyGuestToken(authHeader.slice('Guest '.length).trim());
    }
    let guest: GuestLedgerRecord;
    let guestToken: string;
    if (guestId) {
      guest = ledger.guests[guestId] ?? createFreshGuestRecord(guestId);
      guestToken = authHeader.slice('Guest '.length).trim();
    } else {
      guest = createFreshGuestRecord();
      guestToken = signGuestToken(guest.guestId);
    }

    const effective = getEffectiveStateForGuest(guest.guestId);
    res.json({
      guestToken,
      ...effective.view,
    });
  });

  // Reliable HTTPS REST endpoints for starting chat, AI messaging, status/timer sync & cancellation
  app.post('/api/chat/start', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const { sessionId, partnerIndex, durationMinutes } = req.body ?? {};
    const rewardAmount = typeof durationMinutes === 'number' ? REWARD_BY_MINUTES[durationMinutes] : undefined;
    const partner = typeof partnerIndex === 'number' ? PEOPLE_POOL[partnerIndex] : undefined;

    if (typeof sessionId !== 'string' || !/^[a-zA-Z0-9_-]{4,128}$/.test(sessionId) || !partner || !rewardAmount) {
      res.status(400).json({ error: 'Taarifa za kuanza chat si sahihi.' });
      return;
    }

    const isOnline = partnerOnlineMap.get(partner.index) ?? partner.defaultStatus === 'Online';
    if (!isOnline) {
      res.json({
        offline: true,
        partnerIndex: partner.index,
        partnerName: partner.name,
      });
      return;
    }

    const session = createOrRestoreChatSession({
      ownerId: guestId,
      sessionId,
      partner,
      durationMinutes,
      rewardAmount,
    });
    const secondsLeft = syncSessionStatus(session);
    res.json({
      offline: false,
      sessionId: session.sessionId,
      startedAtMs: session.startedAtMs,
      endsAtMs: session.endsAtMs,
      serverNowMs: Date.now(),
      secondsLeft,
      rewardAmount: session.rewardAmount,
      introText: session.introText,
      status: session.status,
    });
  });

  app.post('/api/chat/message', resolveSessionMiddleware, async (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const { sessionId, text } = req.body ?? {};
    if (typeof sessionId !== 'string' || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Ujumbe si sahihi.' });
      return;
    }

    const session = activeSessions.get(sessionId);
    if (!session || session.ownerId !== guestId) {
      res.status(404).json({ error: 'Kikao cha chat hakikupatikana. Tafadhali anza chat tena.' });
      return;
    }

    if (session.status === 'cancelled') {
      res.status(409).json({ error: 'Kikao hiki cha chat kimefungwa.' });
      return;
    }

    try {
      const replyText = await generatePartnerAiReply(session, text);
      const secondsLeft = syncSessionStatus(session);
      res.json({
        replyText,
        secondsLeft,
        status: session.status,
        completionReceipt: session.completionReceipt,
        durationMinutes: session.durationMinutes,
        rewardAmount: session.rewardAmount,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Hitilafu ya AI imetokea.';
      res.status(502).json({ error: msg });
    }
  });

  app.get('/api/chat/status/:sessionId', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const sessionId = String(req.params.sessionId || '');
    const session = activeSessions.get(sessionId);
    if (!session || session.ownerId !== guestId) {
      res.status(404).json({ error: 'Kikao cha chat hakikupatikana.' });
      return;
    }
    const secondsLeft = syncSessionStatus(session);
    res.json({
      sessionId: session.sessionId,
      status: session.status,
      secondsLeft,
      serverNowMs: Date.now(),
      endsAtMs: session.endsAtMs,
      durationMinutes: session.durationMinutes,
      rewardAmount: session.rewardAmount,
      completionReceipt: session.completionReceipt,
    });
  });

  app.post('/api/chat/cancel', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const { sessionId } = req.body ?? {};
    const session = typeof sessionId === 'string' ? activeSessions.get(sessionId) : undefined;
    if (session && session.ownerId === guestId && session.status === 'active') {
      clearSessionTimers(session);
      session.status = 'cancelled';
    }
    res.json({ cancelled: true });
  });

  // Verify server-timed chat completion and atomically credit reward once to guest/account ledger
  app.post('/api/chat/verify-completion', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const { sessionId, completionReceipt } = req.body ?? {};
    if (typeof sessionId !== 'string' || typeof completionReceipt !== 'string' || !sessionId || !completionReceipt) {
      res.status(400).json({ error: 'Invalid session verification payload.' });
      return;
    }

    const session = activeSessions.get(sessionId);
    if (!session || session.ownerId !== guestId) {
      res.status(404).json({ error: 'Chat session not found for this session.' });
      return;
    }
    syncSessionStatus(session);
    if (session.status !== 'completed' || !session.completionReceipt) {
      res.status(400).json({ error: 'Chat session has not completed its full duration yet.' });
      return;
    }
    if (ledger.redeemedSessions[sessionId]) {
      res.status(409).json({ error: 'Reward already claimed for this chat session.' });
      return;
    }

    const expected = signCompletionReceipt(guestId, sessionId, session.rewardAmount, session.durationMinutes);
    const matches =
      completionReceipt.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(completionReceipt), Buffer.from(expected));
    if (!matches) {
      res.status(403).json({ error: 'Invalid completion receipt.' });
      return;
    }

    // Mark redeemed BEFORE updating balance (strictly one-time claim)
    ledger.redeemedSessions[sessionId] = guestId;
    const now = Date.now();
    const tx: LedgerTransaction = {
      id: sessionId,
      kind: 'reward',
      title: `Chat (${session.partnerName}, dk ${session.durationMinutes})`,
      amount: session.rewardAmount,
      status: 'Imethibitishwa',
      createdAtMs: now,
    };

    const effective = getEffectiveStateForGuest(guestId);
    if (effective.account) {
      effective.account.totalEarnings += session.rewardAmount;
      effective.account.currentBalance += session.rewardAmount;
      effective.account.transactions.push(tx);
      effective.account.updatedAtMs = now;
    } else {
      effective.guest.totalEarnings += session.rewardAmount;
      effective.guest.currentBalance += session.rewardAmount;
      effective.guest.transactions.push(tx);
      effective.guest.updatedAtMs = now;
    }
    saveLedger();

    const updated = getEffectiveStateForGuest(guestId);
    res.json({
      verified: true,
      sessionId,
      rewardAmount: session.rewardAmount,
      durationMinutes: session.durationMinutes,
      state: updated.view,
    });
  });

  // Mark pending verification when visitor clicks Jisajili -> FurusaWeb (never self-activates)
  app.post('/api/account/mark-pending', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const effective = getEffectiveStateForGuest(guestId);
    if (!effective.account && effective.guest.accountStatus === 'inactive') {
      effective.guest.accountStatus = 'pending_verification';
      effective.guest.updatedAtMs = Date.now();
      saveLedger();
    }
    res.json(getEffectiveStateForGuest(guestId).view);
  });

  // FurusaWeb webhook receiver (authenticated via HMAC-SHA256 when secret is configured)
  // Associates and transfers verified guest balance to registered account exactly once
  app.post('/api/webhooks/furusaweb', (req, res) => {
    const secret = process.env.FURUSAWEB_WEBHOOK_SECRET;
    if (!secret) {
      res.status(503).json({
        error: 'FurusaWeb webhook integration is not configured on this server (missing FURUSAWEB_WEBHOOK_SECRET).',
      });
      return;
    }
    const signature = String(req.headers['x-furusaweb-signature'] || '');
    const expected = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body ?? {}))
      .digest('hex');
    if (
      !signature ||
      signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ) {
      res.status(401).json({ error: 'Invalid FurusaWeb webhook signature.' });
      return;
    }

    const status = req.body?.status;
    const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim() : '';
    const activationCode = typeof req.body?.activationCode === 'string' ? req.body.activationCode.trim().toUpperCase() : '';
    const guestIdFromBody = typeof req.body?.guestId === 'string' ? req.body.guestId.trim() : '';
    const accountId =
      typeof req.body?.accountId === 'string' && req.body.accountId.trim()
        ? req.body.accountId.trim()
        : `acc_${reference || activationCode || Date.now()}`;

    if (status !== 'paid') {
      res.status(400).json({ error: 'Invalid FurusaWeb status.' });
      return;
    }

    let matchedGuest: GuestLedgerRecord | undefined;
    if (guestIdFromBody && ledger.guests[guestIdFromBody]) {
      matchedGuest = ledger.guests[guestIdFromBody];
    } else if (activationCode) {
      matchedGuest = Object.values(ledger.guests).find((g) => g.activationCode === activationCode);
    }

    if (!matchedGuest) {
      res.status(404).json({ error: 'Matching guest session not found.' });
      return;
    }

    const activatedAccount = activateAndTransferGuestOnce(
      matchedGuest.guestId,
      accountId,
      reference || `FW_${Date.now()}`,
    );

    res.json({
      received: true,
      accountId: activatedAccount?.accountId,
      accountStatus: activatedAccount?.accountStatus,
      transferredBalance: activatedAccount?.currentBalance ?? 0,
    });
  });

  app.get('/api/account/activation-status', resolveSessionMiddleware, (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const providerConfigured = Boolean(process.env.FURUSAWEB_WEBHOOK_SECRET);
    const effective = getEffectiveStateForGuest(guestId);
    res.json({
      verified: effective.view.accountStatus === 'active',
      providerConfigured,
      state: effective.view,
    });
  });

  // Mobile money withdrawal gateway endpoint (requires active registered account)
  app.post('/api/withdrawals/process', resolveSessionMiddleware, async (req: SessionRequest, res) => {
    const guestId = req.guestId!;
    const effective = getEffectiveStateForGuest(guestId);

    if (effective.view.accountStatus !== 'active') {
      res.status(403).json({
        error: 'Akaunti yako haijasajiliwa na kuthibitishwa bado. Jisajili kupitia FurusaWeb ili kuendelea kutoa pesa.',
      });
      return;
    }

    const { withdrawalId, amount, network, phone } = req.body ?? {};
    const validNetworks = new Set(['M-Pesa', 'Tigo Pesa', 'Airtel Money', 'HaloPesa']);
    if (
      typeof withdrawalId !== 'string' ||
      !/^[a-zA-Z0-9_-]{4,128}$/.test(withdrawalId) ||
      typeof amount !== 'number' ||
      !Number.isInteger(amount) ||
      amount <= 0 ||
      typeof network !== 'string' ||
      !validNetworks.has(network) ||
      typeof phone !== 'string' ||
      !/^0[67]\d{8}$/.test(phone)
    ) {
      res.status(400).json({ error: 'Taarifa za kutoa pesa si sahihi.' });
      return;
    }

    const existing = ledger.withdrawals[withdrawalId];
    if (existing) {
      res.status(200).json({
        ...existing,
        state: getEffectiveStateForGuest(guestId).view,
      });
      return;
    }

    if (effective.view.currentBalance < amount) {
      res.status(400).json({ error: 'Salio lako halitoshi kwa kiasi hiki.' });
      return;
    }

    const apiUrl = process.env.MOBILE_MONEY_API_URL;
    const apiKey = process.env.MOBILE_MONEY_API_KEY;
    const now = Date.now();
    const ownerId = effective.account?.accountId ?? guestId;

    if (!apiUrl || !apiKey) {
      const record: WithdrawalRecord = {
        withdrawalId,
        ownerId,
        amount,
        network,
        phone,
        status: 'pending',
        providerReference: `PENDING_${withdrawalId.slice(0, 16)}`,
        providerConfigured: false,
        message:
          'Ombi limehifadhiwa kama Pending. Malipo ya moja kwa moja yanahitaji kuunganishwa na API ya mtoa huduma (M-Pesa / Tigo Pesa / Airtel Money / HaloPesa).',
        createdAtMs: now,
      };
      ledger.withdrawals[withdrawalId] = record;
      const tx: LedgerTransaction = {
        id: withdrawalId,
        kind: 'withdrawal',
        title: `Toa Pesa (${network} • ${phone})`,
        amount,
        status: 'Pending',
        createdAtMs: now,
      };
      if (effective.account) {
        effective.account.transactions.push(tx);
        effective.account.updatedAtMs = now;
      } else {
        effective.guest.transactions.push(tx);
        effective.guest.updatedAtMs = now;
      }
      saveLedger();
      res.status(202).json({
        ...record,
        state: getEffectiveStateForGuest(guestId).view,
      });
      return;
    }

    try {
      const gatewayResp = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          reference: withdrawalId,
          amount,
          currency: 'TZS',
          network,
          phone,
          ownerId,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const data = (await gatewayResp.json().catch(() => ({}))) as {
        reference?: string;
        status?: string;
        message?: string;
      };
      if (!gatewayResp.ok) {
        const failed: WithdrawalRecord = {
          withdrawalId,
          ownerId,
          amount,
          network,
          phone,
          status: 'failed',
          providerConfigured: true,
          providerReference: data.reference || `ERR_${withdrawalId.slice(0, 12)}`,
          message: data.message || 'Mtoa huduma wa malipo amekataa muamala. Salio lako halijakatwa.',
          createdAtMs: now,
        };
        ledger.withdrawals[withdrawalId] = failed;
        saveLedger();
        res.status(502).json({
          ...failed,
          state: getEffectiveStateForGuest(guestId).view,
        });
        return;
      }

      const finalStatus = data.status === 'completed' ? 'completed' : 'pending';
      const record: WithdrawalRecord = {
        withdrawalId,
        ownerId,
        amount,
        network,
        phone,
        status: finalStatus,
        providerConfigured: true,
        providerReference: data.reference || `MM_${withdrawalId.slice(0, 14)}`,
        message: data.message || 'Ombi la malipo limetumwa kwa mtoa huduma.',
        createdAtMs: now,
      };
      ledger.withdrawals[withdrawalId] = record;

      const tx: LedgerTransaction = {
        id: withdrawalId,
        kind: 'withdrawal',
        title: `Toa Pesa (${network} • ${phone})`,
        amount,
        status: finalStatus === 'completed' ? 'Imekamilika' : 'Pending',
        createdAtMs: now,
      };

      if (effective.account) {
        if (finalStatus === 'completed') {
          effective.account.currentBalance = Math.max(0, effective.account.currentBalance - amount);
          effective.account.withdrawnAmount += amount;
        }
        effective.account.transactions.push(tx);
        effective.account.updatedAtMs = now;
      } else {
        if (finalStatus === 'completed') {
          effective.guest.currentBalance = Math.max(0, effective.guest.currentBalance - amount);
          effective.guest.withdrawnAmount += amount;
        }
        effective.guest.transactions.push(tx);
        effective.guest.updatedAtMs = now;
      }
      saveLedger();
      res.status(200).json({
        ...record,
        state: getEffectiveStateForGuest(guestId).view,
      });
    } catch {
      const failed: WithdrawalRecord = {
        withdrawalId,
        ownerId,
        amount,
        network,
        phone,
        status: 'failed',
        providerConfigured: true,
        providerReference: `TIMEOUT_${withdrawalId.slice(0, 12)}`,
        message: 'Imeshindwa kuwasiliana na mtoa huduma wa malipo. Salio lako halijakatwa.',
        createdAtMs: now,
      };
      ledger.withdrawals[withdrawalId] = failed;
      saveLedger();
      res.status(504).json({
        ...failed,
        state: getEffectiveStateForGuest(guestId).view,
      });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (reqUrl.pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
  wss.on('connection', (ws) => {
    let authedGuestId: string | null = null;
    let callTimeout: NodeJS.Timeout | null = null;

    const send = (payload: Record<string, unknown>) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    ws.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      if (msg.type === 'auth') {
        if (typeof msg.guestToken === 'string') {
          const gid = verifyGuestToken(msg.guestToken);
          if (gid) {
            authedGuestId = gid;
            peerSockets.set(authedGuestId, ws);
            send({ type: 'auth:ok', guestId: authedGuestId });
            return;
          }
        }
        if (typeof msg.token === 'string') {
          try {
            const decoded = await adminAuth.verifyIdToken(msg.token);
            authedGuestId = `guest_fb_${decoded.uid}`;
            peerSockets.set(authedGuestId, ws);
            send({ type: 'auth:ok', guestId: authedGuestId });
            return;
          } catch {
            // fall through to error
          }
        }
        send({ type: 'auth:error', error: 'Invalid session authentication token.' });
        return;
      }

      if (!authedGuestId) {
        send({ type: 'error', error: 'Guest session authentication required.' });
        return;
      }

      if (msg.type === 'chat:start') {
        const sessionId = typeof msg.sessionId === 'string' ? msg.sessionId : '';
        const partnerIndex = typeof msg.partnerIndex === 'number' ? msg.partnerIndex : -1;
        const durationMinutes = typeof msg.durationMinutes === 'number' ? msg.durationMinutes : 0;
        const rewardAmount = REWARD_BY_MINUTES[durationMinutes];
        const partner = PEOPLE_POOL[partnerIndex];

        if (!/^[a-zA-Z0-9_-]{4,128}$/.test(sessionId) || !partner || !rewardAmount) {
          send({ type: 'chat:error', error: 'Invalid chat parameters.' });
          return;
        }

        const isOnline = partnerOnlineMap.get(partnerIndex) ?? partner.defaultStatus === 'Online';
        if (!isOnline) {
          send({ type: 'chat:offline', partnerIndex, partnerName: partner.name });
          return;
        }

        const existedBefore = activeSessions.has(sessionId);
        const session = createOrRestoreChatSession({
          ownerId: authedGuestId,
          sessionId,
          partner,
          durationMinutes,
          rewardAmount,
        });
        const left = syncSessionStatus(session);

        send({
          type: 'chat:started',
          sessionId,
          secondsLeft: left,
          rewardAmount,
        });

        if (!existedBefore) {
          const thinkMs = [1200, 1600, 2000][Math.floor(Math.random() * 3)];
          session.thinkTimer = setTimeout(() => {
            if (session.status !== 'active') return;
            send({ type: 'chat:typing', sessionId, isTyping: true });
            session.typeTimer = setTimeout(() => {
              if (session.status !== 'active') return;
              send({ type: 'chat:typing', sessionId, isTyping: false });
              send({ type: 'chat:reply', sessionId, text: session.introText });
            }, 900);
          }, thinkMs);
        }
        return;
      }

      if (msg.type === 'chat:message') {
        const sessionId = typeof msg.sessionId === 'string' ? msg.sessionId : '';
        const text = typeof msg.text === 'string' ? msg.text.trim() : '';
        const session = activeSessions.get(sessionId);
        if (!session || session.ownerId !== authedGuestId || session.status !== 'active' || !text) {
          return;
        }
        send({ type: 'chat:typing', sessionId, isTyping: true });
        try {
          const replyText = await generatePartnerAiReply(session, text);
          send({ type: 'chat:typing', sessionId, isTyping: false });
          if (activeSessions.get(sessionId)?.status !== 'cancelled') {
            send({ type: 'chat:reply', sessionId, text: replyText });
          }
        } catch (err) {
          send({ type: 'chat:typing', sessionId, isTyping: false });
          send({
            type: 'chat:error',
            sessionId,
            error: err instanceof Error ? err.message : 'Hitilafu ya AI imetokea.',
          });
        }
        return;
      }

      if (msg.type === 'chat:cancel') {
        const sessionId = typeof msg.sessionId === 'string' ? msg.sessionId : '';
        const session = activeSessions.get(sessionId);
        if (session && session.ownerId === authedGuestId && session.status === 'active') {
          clearSessionTimers(session);
          session.status = 'cancelled';
          send({ type: 'chat:cancelled', sessionId });
        }
        return;
      }

      if (msg.type === 'call:start') {
        const partnerIndex = typeof msg.partnerIndex === 'number' ? msg.partnerIndex : -1;
        const callType = msg.callType === 'video' ? 'video' : 'voice';
        const partner = PEOPLE_POOL[partnerIndex];
        if (!partner) return;
        const isOnline = partnerOnlineMap.get(partnerIndex) ?? partner.defaultStatus === 'Online';
        if (!isOnline) {
          send({ type: 'call:unavailable', partnerIndex, reason: 'offline' });
          return;
        }
        if (callTimeout) clearTimeout(callTimeout);
        send({ type: 'call:ringing', partnerIndex, callType, ringSeconds: 5 });
        callTimeout = setTimeout(() => {
          send({ type: 'call:no_answer', partnerIndex, reason: 'no_peer_answer' });
        }, 5000);
        return;
      }

      if (msg.type === 'call:hangup') {
        if (callTimeout) clearTimeout(callTimeout);
        send({ type: 'call:ended' });
        return;
      }

      if (msg.type === 'webrtc:signal' && typeof msg.targetUid === 'string') {
        const target = peerSockets.get(msg.targetUid);
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(
            JSON.stringify({
              type: 'webrtc:signal',
              fromUid: authedGuestId,
              signal: msg.signal,
            }),
          );
        }
      }
    });

    ws.on('close', () => {
      if (callTimeout) clearTimeout(callTimeout);
      // Do NOT cancel active chat sessions when a WebSocket disconnects/reconnects in production
      if (authedGuestId && peerSockets.get(authedGuestId) === ws) {
        peerSockets.delete(authedGuestId);
      }
    });
  });

  setInterval(() => {
    const indexes = PEOPLE_POOL.map((p) => p.index);
    for (let i = indexes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
    }
    const onlineCount = 60 + Math.floor(Math.random() * 31);
    const statuses: Record<number, 'Online' | 'Offline'> = {};
    indexes.forEach((idx, pos) => {
      const online = pos < onlineCount;
      partnerOnlineMap.set(idx, online);
      statuses[idx] = online ? 'Online' : 'Offline';
    });
    const payload = JSON.stringify({ type: 'presence:update', statuses });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }, 5000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {
          server,
          path: '/vite-hmr',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`WebPesa server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
