import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CallModal } from './components/CallModal.tsx';
import {
  ChatDurationModal,
  ChatSessionModal,
  RewardConfirmationModal,
  type ChatBubbleItem,
} from './components/ChatModals.tsx';
import { CustomerCareModal } from './components/CustomerCareModal.tsx';
import { InstallModal } from './components/InstallModal.tsx';
import { WithdrawModal, type MobileNetwork } from './components/WithdrawModal.tsx';
import { WithdrawRegistrationModal } from './components/WithdrawRegistrationModal.tsx';
import { WelcomeBanner } from './components/WelcomeBanner.tsx';
import { siteConfig } from './config/siteConfig.ts';
import {
  PEOPLE_POOL,
  REWARD_BY_MINUTES,
  USER_REVIEWS,
  type PersonProfile,
  type PresenceStatus,
} from './data/people.ts';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import {
  guestFetch,
  initOrRestoreGuestSession,
  type AccountStatus,
  type GuestAccountState,
} from './lib/guestSession.ts';

const VISIBLE_PEOPLE_COUNT = 30;
const PEOPLE_ORDER_KEY = 'webpesa_people_order_v1';

function formatTZS(n: number): string {
  return 'TZS ' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

function makeShuffledOrder(prev?: number[]): number[] {
  const next = prev ? [...prev] : PEOPLE_POOL.map((p) => p.index);
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function loadInitialOrder(): number[] {
  try {
    const raw = localStorage.getItem(PEOPLE_ORDER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length === PEOPLE_POOL.length &&
        new Set(parsed).size === PEOPLE_POOL.length
      ) {
        const shuffled = makeShuffledOrder(parsed as number[]);
        localStorage.setItem(PEOPLE_ORDER_KEY, JSON.stringify(shuffled));
        return shuffled;
      }
    }
  } catch {
    // ignore storage errors
  }
  const initial = makeShuffledOrder();
  try {
    localStorage.setItem(PEOPLE_ORDER_KEY, JSON.stringify(initial));
  } catch {
    // ignore storage errors
  }
  return initial;
}

function PersonAvatar({ person }: { person: PersonProfile }) {
  const [failed, setFailed] = useState(false);
  const initials = person.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (failed) {
    return (
      <div className="avatarFallback" aria-label={person.name}>
        {initials}
      </div>
    );
  }

  return (
    <img
      className="avatar"
      src={person.avatar}
      alt={person.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

const INITIAL_GUEST_STATE: GuestAccountState = {
  sessionId: '',
  activationCode: '',
  isRegistered: false,
  accountStatus: 'inactive',
  totalEarnings: 0,
  currentBalance: 0,
  withdrawnAmount: 0,
  transactions: [],
};

export default function App() {
  const isNetworkOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Secure temporary guest session & balance ledger (starts at TZS 0, persisted across visits)
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [accountState, setAccountState] = useState<GuestAccountState>(INITIAL_GUEST_STATE);
  const [activationNotice, setActivationNotice] = useState('');

  // People & Presence
  const [peopleOrder, setPeopleOrder] = useState<number[]>(() => loadInitialOrder());
  const [presenceMap, setPresenceMap] = useState<Record<number, PresenceStatus>>(() => {
    const init: Record<number, PresenceStatus> = {};
    PEOPLE_POOL.forEach((p) => {
      init[p.index] = p.defaultStatus;
    });
    return init;
  });
  const [onlineCounter, setOnlineCounter] = useState(3490);

  // Modals state
  const [careOpen, setCareOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawRegOpen, setWithdrawRegOpen] = useState(false);

  // Call modal state
  const [callState, setCallState] = useState<{
    open: boolean;
    person: PersonProfile | null;
    callType: 'voice' | 'video';
    outcome: 'ringing' | 'unavailable' | 'no_answer' | 'connected';
  }>({
    open: false,
    person: null,
    callType: 'voice',
    outcome: 'ringing',
  });

  // Chat state
  const [durationModalPerson, setDurationModalPerson] = useState<PersonProfile | null>(null);
  const [chatState, setChatState] = useState<{
    open: boolean;
    sessionId: string | null;
    person: PersonProfile | null;
    isOfflineSession: boolean;
    secondsLeft: number;
    endsAtMs: number;
    durationMinutes: number;
    rewardAmount: number;
    messages: ChatBubbleItem[];
    isRemoteTyping: boolean;
    aiError?: string;
  }>({
    open: false,
    sessionId: null,
    person: null,
    isOfflineSession: false,
    secondsLeft: 0,
    endsAtMs: 0,
    durationMinutes: 0,
    rewardAmount: 0,
    messages: [],
    isRemoteTyping: false,
    aiError: undefined,
  });

  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    rewardAmount: number;
    minutes: number;
    errorMessage?: string;
  }>({
    open: false,
    rewardAmount: 0,
    minutes: 0,
  });

  // Verified privacy-protected backend transactions feed (for bottom Recent Transactions)
  const [verifiedFeed, setVerifiedFeed] = useState<
    Array<{
      id: string;
      kind: 'reward' | 'withdrawal';
      recipient: string;
      title: string;
      amount: number;
      status: string;
      createdAtMs: number;
    }>
  >([]);

  // Genuine successful withdrawals ONLY for top floating pop-up notifications
  const [successfulWithdrawals, setSuccessfulWithdrawals] = useState<
    Array<{
      id: string;
      recipient: string;
      amount: number;
      network: string;
      status: string;
      createdAtMs: number;
    }>
  >([]);
  const [popupTx, setPopupTx] = useState<{
    recipient: string;
    amount: number;
    network: string;
    status: string;
    visible: boolean;
    exitOffsetX: number;
  } | null>(null);
  const [popupDragX, setPopupDragX] = useState(0);
  const [isPopupDragging, setIsPopupDragging] = useState(false);

  const popupTimersRef = useRef<{
    show?: ReturnType<typeof setTimeout>;
    hide?: ReturnType<typeof setTimeout>;
    remove?: ReturnType<typeof setTimeout>;
  }>({});
  const popupControlRef = useRef<{
    active: boolean;
    lastId: string;
    lastGapMs: number;
    scheduleNext: ((delayMs: number) => void) | null;
  }>({
    active: false,
    lastId: '',
    lastGapMs: -1,
    scheduleNext: null,
  });
  const popupSwipeRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    currentX: number;
    lockedAxis: 'x' | 'y' | null;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    currentX: 0,
    lockedAxis: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const chatStateRef = useRef(chatState);
  chatStateRef.current = chatState;
  const completedSessionsRef = useRef<Set<string>>(new Set());
  const introTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize or restore secure temporary guest session on load
  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await initOrRestoreGuestSession();
        if (!active) return;
        setGuestToken(res.guestToken);
        setAccountState(res.state);
      } catch {
        // Ignore transient offline init failure
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  // Online header counter matching reference cadence (5s, 10s, 30s, 45s, 55s)
  useEffect(() => {
    const delays = [5000, 10000, 30000, 45000, 55000];
    let step = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const delta = Math.floor(Math.random() * 31) + 5;
      const dir = Math.random() < 0.5 ? -1 : 1;
      setOnlineCounter((prev) => Math.max(3200, Math.min(3800, prev + dir * delta)));
      const delay = delays[step % delays.length];
      step++;
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delays[0]);
    return () => clearTimeout(timer);
  }, []);

  const refreshVerifiedFeed = useCallback(async () => {
    try {
      const [recentRes, withdrawalsRes] = await Promise.allSettled([
        fetch('/api/transactions/recent'),
        fetch('/api/withdrawals/recent-successful'),
      ]);

      if (recentRes.status === 'fulfilled' && recentRes.value.ok) {
        const data = (await recentRes.value.json()) as {
          transactions?: Array<{
            id: string;
            kind: 'reward' | 'withdrawal';
            recipient: string;
            title: string;
            amount: number;
            status: string;
            createdAtMs: number;
          }>;
        };
        if (Array.isArray(data.transactions)) {
          setVerifiedFeed(data.transactions);
        }
      }

      if (withdrawalsRes.status === 'fulfilled' && withdrawalsRes.value.ok) {
        const wData = (await withdrawalsRes.value.json()) as {
          withdrawals?: Array<{
            id: string;
            recipient: string;
            amount: number;
            network: string;
            status: string;
            createdAtMs: number;
          }>;
        };
        if (Array.isArray(wData.withdrawals)) {
          const incoming = wData.withdrawals;
          setSuccessfulWithdrawals((prev) => {
            if (
              prev.length === incoming.length &&
              prev.every(
                (p, idx) =>
                  p.id === incoming[idx]?.id && p.createdAtMs === incoming[idx]?.createdAtMs,
              )
            ) {
              return prev;
            }
            return incoming;
          });
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshVerifiedFeed();
    const poll = setInterval(() => void refreshVerifiedFeed(), 15000);
    return () => clearInterval(poll);
  }, [refreshVerifiedFeed]);

  const getVariedPopupGapMs = useCallback(() => {
    const choices = [8000, 9200, 10000, 10800, 12000];
    const filtered = choices.filter((c) => c !== popupControlRef.current.lastGapMs);
    const picked = filtered[Math.floor(Math.random() * filtered.length)] ?? 10000;
    popupControlRef.current.lastGapMs = picked;
    return picked;
  }, []);

  const dismissPopupNow = useCallback(
    (direction?: 'left' | 'right') => {
      clearTimeout(popupTimersRef.current.hide);
      clearTimeout(popupTimersRef.current.remove);
      setIsPopupDragging(false);
      setPopupDragX(0);

      const exitOffsetX = direction === 'left' ? -180 : direction === 'right' ? 180 : 0;
      setPopupTx((prev) => (prev ? { ...prev, visible: false, exitOffsetX } : null));

      popupTimersRef.current.remove = setTimeout(() => {
        setPopupTx(null);
        if (popupControlRef.current.active && popupControlRef.current.scheduleNext) {
          popupControlRef.current.scheduleNext(getVariedPopupGapMs());
        }
      }, 260);
    },
    [getVariedPopupGapMs],
  );

  // Top floating pop-up notifications driven strictly by genuine successful WITHDRAWALS ONLY
  useEffect(() => {
    if (successfulWithdrawals.length === 0) {
      clearTimeout(popupTimersRef.current.show);
      clearTimeout(popupTimersRef.current.hide);
      clearTimeout(popupTimersRef.current.remove);
      popupControlRef.current.active = false;
      popupControlRef.current.scheduleNext = null;
      setPopupTx(null);
      return;
    }

    popupControlRef.current.active = true;

    const scheduleNext = (delayMs: number) => {
      clearTimeout(popupTimersRef.current.show);
      popupTimersRef.current.show = setTimeout(() => {
        if (!popupControlRef.current.active || successfulWithdrawals.length === 0) return;

        const candidates = successfulWithdrawals.filter(
          (w) => w.id !== popupControlRef.current.lastId,
        );
        const pool = candidates.length > 0 ? candidates : successfulWithdrawals;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        popupControlRef.current.lastId = picked.id;

        setIsPopupDragging(false);
        setPopupDragX(0);
        setPopupTx({
          recipient: picked.recipient,
          amount: picked.amount,
          network: picked.network,
          status: picked.status,
          visible: false,
          exitOffsetX: 0,
        });

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!popupControlRef.current.active) return;
            setPopupTx((prev) => (prev ? { ...prev, visible: true } : null));
          });
        });

        clearTimeout(popupTimersRef.current.hide);
        popupTimersRef.current.hide = setTimeout(() => {
          if (!popupControlRef.current.active) return;
          dismissPopupNow();
        }, 1500 + 280);
      }, delayMs);
    };

    popupControlRef.current.scheduleNext = scheduleNext;
    scheduleNext(getVariedPopupGapMs());

    return () => {
      popupControlRef.current.active = false;
      popupControlRef.current.scheduleNext = null;
      clearTimeout(popupTimersRef.current.show);
      clearTimeout(popupTimersRef.current.hide);
      clearTimeout(popupTimersRef.current.remove);
    };
  }, [successfulWithdrawals, dismissPopupNow, getVariedPopupGapMs]);

  // Periodic initial presence fetch
  useEffect(() => {
    let active = true;
    const fetchPresence = async () => {
      try {
        const res = await fetch('/api/presence');
        if (!res.ok) return;
        const data = (await res.json()) as { statuses?: Record<number, PresenceStatus> };
        if (active && data.statuses) {
          setPresenceMap(data.statuses);
        }
      } catch {
        // ignore network hiccup
      }
    };
    void fetchPresence();
    return () => {
      active = false;
    };
  }, []);

  // Verify chat completion on backend & credit guest/account ledger once
  const handleVerifiedChatCompletion = useCallback(
    async (payload: {
      sessionId: string;
      durationMinutes: number;
      rewardAmount: number;
      completionReceipt: string;
    }) => {
      if (!payload.sessionId || completedSessionsRef.current.has(payload.sessionId)) {
        return;
      }
      completedSessionsRef.current.add(payload.sessionId);

      if (introTimerRef.current) {
        clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }

      setChatState((prev) => ({
        ...prev,
        open: false,
        isRemoteTyping: false,
        endsAtMs: 0,
      }));

      try {
        const resp = await guestFetch('/api/chat/verify-completion', {
          method: 'POST',
          body: JSON.stringify({
            sessionId: payload.sessionId,
            completionReceipt: payload.completionReceipt,
          }),
        });
        const verifyData = (await resp.json()) as {
          verified?: boolean;
          rewardAmount?: number;
          durationMinutes?: number;
          state?: GuestAccountState;
          error?: string;
        };

        if (!resp.ok || !verifyData.verified) {
          setRewardModal({
            open: true,
            rewardAmount: 0,
            minutes: payload.durationMinutes,
            errorMessage: verifyData.error || 'Imeshindwa kuthibitisha malipo ya chat kwenye seva.',
          });
          return;
        }

        if (verifyData.state) {
          setAccountState(verifyData.state);
        }
        void refreshVerifiedFeed();

        const reward = verifyData.rewardAmount ?? payload.rewardAmount;
        setRewardModal({
          open: true,
          rewardAmount: reward,
          minutes: payload.durationMinutes,
        });
      } catch (err) {
        setRewardModal({
          open: true,
          rewardAmount: 0,
          minutes: payload.durationMinutes,
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Hitilafu ya mtandao imetokea wakati wa kuhifadhi reward yako.',
        });
      }
    },
    [refreshVerifiedFeed],
  );

  // Guaranteed live countdown timer + server status completion check (independent of WebSocket stability)
  useEffect(() => {
    if (!chatState.open || chatState.isOfflineSession || !chatState.sessionId) {
      return;
    }

    const activeSessionId = chatState.sessionId;
    const durationMinutes = chatState.durationMinutes;
    const rewardAmount = chatState.rewardAmount;
    let checkingCompletion = false;
    let cancelled = false;

    const checkServerStatus = async () => {
      if (checkingCompletion || cancelled || completedSessionsRef.current.has(activeSessionId)) {
        return;
      }
      checkingCompletion = true;
      try {
        const resp = await guestFetch(`/api/chat/status/${encodeURIComponent(activeSessionId)}`);
        if (!resp.ok || cancelled) return;
        const data = (await resp.json()) as {
          status?: 'active' | 'completed' | 'cancelled';
          secondsLeft?: number;
          completionReceipt?: string;
          durationMinutes?: number;
          rewardAmount?: number;
        };
        if (cancelled) return;
        if (data.status === 'completed' && data.completionReceipt) {
          void handleVerifiedChatCompletion({
            sessionId: activeSessionId,
            durationMinutes: data.durationMinutes ?? durationMinutes,
            rewardAmount: data.rewardAmount ?? rewardAmount,
            completionReceipt: data.completionReceipt,
          });
          return;
        }
        if (typeof data.secondsLeft === 'number' && data.secondsLeft > 0) {
          const syncedEndsAt = Date.now() + data.secondsLeft * 1000;
          setChatState((prev) =>
            prev.sessionId === activeSessionId && Math.abs(syncedEndsAt - prev.endsAtMs) > 2000
              ? { ...prev, secondsLeft: data.secondsLeft!, endsAtMs: syncedEndsAt }
              : prev,
          );
        }
      } catch {
        // ignore transient polling error
      } finally {
        checkingCompletion = false;
      }
    };

    const tickInterval = setInterval(() => {
      const current = chatStateRef.current;
      if (!current.open || current.sessionId !== activeSessionId || !current.endsAtMs) return;
      const left = Math.max(0, Math.ceil((current.endsAtMs - Date.now()) / 1000));
      setChatState((prev) =>
        prev.sessionId === activeSessionId && prev.secondsLeft !== left
          ? { ...prev, secondsLeft: left }
          : prev,
      );
      if (left <= 0) {
        void checkServerStatus();
      }
    }, 1000);

    const statusPoll = setInterval(() => {
      void checkServerStatus();
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(tickInterval);
      clearInterval(statusPoll);
    };
  }, [
    chatState.open,
    chatState.isOfflineSession,
    chatState.sessionId,
    chatState.durationMinutes,
    chatState.rewardAmount,
    handleVerifiedChatCompletion,
  ]);

  // WebSocket connection authenticated with secure temporary guest session token
  useEffect(() => {
    if (!guestToken) return;

    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'auth', guestToken }));
        };

        ws.onmessage = (event) => {
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(String(event.data));
          } catch {
            return;
          }

          if (msg.type === 'presence:update' && msg.statuses) {
            setPresenceMap(msg.statuses as Record<number, PresenceStatus>);
            setPeopleOrder((prev) => makeShuffledOrder(prev));
            return;
          }

          if (msg.type === 'chat:tick') {
            const left = Number(msg.secondsLeft) || 0;
            const syncedEndsAt = Date.now() + left * 1000;
            setChatState((prev) =>
              prev.sessionId === msg.sessionId && Math.abs(syncedEndsAt - prev.endsAtMs) > 2000
                ? { ...prev, secondsLeft: left, endsAtMs: syncedEndsAt }
                : prev,
            );
            return;
          }

          if (msg.type === 'chat:typing') {
            setChatState((prev) =>
              prev.sessionId === msg.sessionId
                ? { ...prev, isRemoteTyping: Boolean(msg.isTyping) }
                : prev,
            );
            return;
          }

          if (msg.type === 'chat:reply') {
            const text = String(msg.text || '');
            const sid = String(msg.sessionId || '');
            setChatState((prev) =>
              prev.sessionId === sid
                ? {
                    ...prev,
                    isRemoteTyping: false,
                    aiError: undefined,
                    messages: [
                      ...prev.messages,
                      { id: `them_${Date.now()}_${Math.random()}`, sender: 'them', text },
                    ],
                  }
                : prev,
            );
            return;
          }

          if (msg.type === 'chat:error') {
            const sid = String(msg.sessionId || '');
            const errorMsg = String(msg.error || 'Hitilafu ya mawasiliano imetokea.');
            setChatState((prev) =>
              prev.sessionId === sid
                ? { ...prev, isRemoteTyping: false, aiError: errorMsg }
                : prev,
            );
            return;
          }

          if (msg.type === 'chat:offline') {
            setChatState((prev) => ({
              ...prev,
              isOfflineSession: true,
              isRemoteTyping: false,
            }));
            return;
          }

          if (msg.type === 'chat:completed') {
            void handleVerifiedChatCompletion({
              sessionId: String(msg.sessionId),
              durationMinutes: Number(msg.durationMinutes) || 1,
              rewardAmount: Number(msg.rewardAmount) || 0,
              completionReceipt: String(msg.completionReceipt || ''),
            });
            return;
          }

          if (msg.type === 'call:unavailable') {
            setCallState((prev) => ({ ...prev, outcome: 'unavailable' }));
            return;
          }

          if (msg.type === 'call:no_answer') {
            setCallState((prev) => ({ ...prev, outcome: 'no_answer' }));
          }
        };

        ws.onclose = () => {
          if (!closed) {
            reconnectTimer = setTimeout(connect, 2500);
          }
        };
      } catch {
        if (!closed) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      }
    };

    connect();

    return () => {
      closed = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [guestToken, handleVerifiedChatCompletion]);

  const handleRegistrationClick = async () => {
    try {
      const resp = await guestFetch('/api/account/mark-pending', { method: 'POST' });
      if (resp.ok) {
        const updated = (await resp.json()) as GuestAccountState;
        setAccountState(updated);
      }
      setActivationNotice(
        'Ukurasa wa usajili wa FurusaWeb umefunguliwa. Ukimaliza usajili na uthibitisho wa malipo, salio lako litahamishiwa moja kwa moja na utaweza kutoa pesa.',
      );
    } catch {
      // ignore offline error
    }
  };

  const handleCheckActivationStatus = async (): Promise<{ verified: boolean; message: string }> => {
    try {
      const resp = await guestFetch('/api/account/activation-status');
      const data = (await resp.json()) as {
        verified?: boolean;
        providerConfigured?: boolean;
        state?: GuestAccountState;
      };
      if (data.state) {
        setAccountState(data.state);
      }
      if (data.verified) {
        setActivationNotice('Akaunti yako imethibitishwa na salio lako limeunganishwa rasmi.');
        setWithdrawRegOpen(false);
        setWithdrawOpen(true);
        return {
          verified: true,
          message: 'Akaunti yako imethibitishwa! Unaweza kuendelea kutoa pesa sasa.',
        };
      }
      if (!data.providerConfigured) {
        return {
          verified: false,
          message:
            'Hali: Pending Verification. Uthibitisho wa moja kwa moja unasubiri kuunganishwa kwa webhook rasmi ya FurusaWeb (FURUSAWEB_WEBHOOK_SECRET). Salio lako limehifadhiwa salama.',
        };
      }
      return {
        verified: false,
        message:
          'Bado hatujapokea uthibitisho wa malipo kutoka FurusaWeb. Maliza usajili kisha angalia tena.',
      };
    } catch {
      return {
        verified: false,
        message: 'Imeshindwa kukagua hali ya uthibitisho kwa sasa.',
      };
    }
  };

  // Requirement 1: Visitors select any profile and open chat immediately without registration
  const handleOpenChatDuration = (person: PersonProfile) => {
    setDurationModalPerson(person);
  };

  const handleSelectDuration = async (minutes: number, amount: number) => {
    if (!durationModalPerson) return;
    const person = durationModalPerson;
    setDurationModalPerson(null);

    if (introTimerRef.current) {
      clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }

    const liveStatus = presenceMap[person.index] ?? person.defaultStatus;
    if (liveStatus === 'Offline') {
      setChatState({
        open: true,
        sessionId: null,
        person,
        isOfflineSession: true,
        secondsLeft: 0,
        endsAtMs: 0,
        durationMinutes: minutes,
        rewardAmount: amount,
        messages: [],
        isRemoteTyping: false,
        aiError: undefined,
      });
      return;
    }

    // Ensure guest session token exists even if initial fetch was still completing
    let activeToken = guestToken;
    let effectiveGuestId = accountState.sessionId || 'guest';
    if (!activeToken) {
      try {
        const res = await initOrRestoreGuestSession();
        activeToken = res.guestToken;
        effectiveGuestId = res.state.sessionId || effectiveGuestId;
        setGuestToken(res.guestToken);
        setAccountState(res.state);
      } catch {
        // continue gracefully
      }
    }

    const sessionId = `sess_${effectiveGuestId.slice(0, 14)}_${Date.now()}`;
    const authoritativeAmount = REWARD_BY_MINUTES[minutes] ?? amount;
    const initialEndsAtMs = Date.now() + minutes * 60 * 1000;

    setChatState({
      open: true,
      sessionId,
      person,
      isOfflineSession: false,
      secondsLeft: minutes * 60,
      endsAtMs: initialEndsAtMs,
      durationMinutes: minutes,
      rewardAmount: authoritativeAmount,
      messages: [],
      isRemoteTyping: true,
      aiError: undefined,
    });

    try {
      const startResp = await guestFetch('/api/chat/start', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          partnerIndex: person.index,
          durationMinutes: minutes,
        }),
      });
      const startData = (await startResp.json()) as {
        offline?: boolean;
        secondsLeft?: number;
        introText?: string;
        error?: string;
      };

      if (!startResp.ok) {
        setChatState((prev) =>
          prev.sessionId === sessionId
            ? {
                ...prev,
                isRemoteTyping: false,
                aiError: startData.error || 'Imeshindwa kuanzisha chat kwenye seva.',
              }
            : prev,
        );
        return;
      }

      if (startData.offline) {
        setChatState((prev) =>
          prev.sessionId === sessionId
            ? { ...prev, isOfflineSession: true, isRemoteTyping: false, endsAtMs: 0 }
            : prev,
        );
        return;
      }

      if (typeof startData.secondsLeft === 'number') {
        const syncedEndsAt = Date.now() + startData.secondsLeft * 1000;
        setChatState((prev) =>
          prev.sessionId === sessionId
            ? { ...prev, secondsLeft: startData.secondsLeft!, endsAtMs: syncedEndsAt }
            : prev,
        );
      }

      if (startData.introText) {
        const intro = startData.introText;
        introTimerRef.current = setTimeout(() => {
          setChatState((prev) =>
            prev.sessionId === sessionId
              ? {
                  ...prev,
                  isRemoteTyping: false,
                  messages:
                    prev.messages.length === 0
                      ? [{ id: `them_intro_${Date.now()}`, sender: 'them', text: intro }]
                      : prev.messages,
                }
              : prev,
          );
        }, 900);
      } else {
        setChatState((prev) =>
          prev.sessionId === sessionId ? { ...prev, isRemoteTyping: false } : prev,
        );
      }
    } catch {
      setChatState((prev) =>
        prev.sessionId === sessionId
          ? {
              ...prev,
              isRemoteTyping: false,
              aiError: 'Hitilafu ya mtandao wakati wa kuanza mazungumzo.',
            }
          : prev,
      );
    }
  };

  const handleSendMessage = async (text: string) => {
    const sid = chatState.sessionId;
    if (!sid || chatState.isOfflineSession) return;

    setChatState((prev) => ({
      ...prev,
      isRemoteTyping: true,
      aiError: undefined,
      messages: [...prev.messages, { id: `me_${Date.now()}`, sender: 'me', text }],
    }));

    try {
      const resp = await guestFetch('/api/chat/message', {
        method: 'POST',
        body: JSON.stringify({ sessionId: sid, text }),
      });
      const data = (await resp.json()) as {
        replyText?: string;
        secondsLeft?: number;
        status?: 'active' | 'completed' | 'cancelled';
        completionReceipt?: string;
        durationMinutes?: number;
        rewardAmount?: number;
        error?: string;
      };

      if (!resp.ok || !data.replyText) {
        setChatState((prev) =>
          prev.sessionId === sid
            ? {
                ...prev,
                isRemoteTyping: false,
                aiError: data.error || 'Imeshindwa kupata jibu kutoka kwa mshirika wako.',
              }
            : prev,
        );
        return;
      }

      setChatState((prev) =>
        prev.sessionId === sid
          ? {
              ...prev,
              isRemoteTyping: false,
              aiError: undefined,
              ...(typeof data.secondsLeft === 'number'
                ? {
                    secondsLeft: data.secondsLeft,
                    endsAtMs: Date.now() + data.secondsLeft * 1000,
                  }
                : {}),
              messages: [
                ...prev.messages,
                { id: `them_${Date.now()}_${Math.random()}`, sender: 'them', text: data.replyText! },
              ],
            }
          : prev,
      );

      if (data.status === 'completed' && data.completionReceipt) {
        void handleVerifiedChatCompletion({
          sessionId: sid,
          durationMinutes: data.durationMinutes ?? chatStateRef.current.durationMinutes,
          rewardAmount: data.rewardAmount ?? chatStateRef.current.rewardAmount,
          completionReceipt: data.completionReceipt,
        });
      }
    } catch {
      setChatState((prev) =>
        prev.sessionId === sid
          ? {
              ...prev,
              isRemoteTyping: false,
              aiError: 'Hitilafu ya mtandao wakati wa kutuma ujumbe. Jaribu tena.',
            }
          : prev,
      );
    }
  };

  const handleCloseChat = () => {
    const sid = chatState.sessionId;
    if (introTimerRef.current) {
      clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (sid && !chatState.isOfflineSession) {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'chat:cancel', sessionId: sid }));
      }
      void guestFetch('/api/chat/cancel', {
        method: 'POST',
        body: JSON.stringify({ sessionId: sid }),
      }).catch(() => {});
    }
    setChatState((prev) => ({
      ...prev,
      open: false,
      sessionId: null,
      endsAtMs: 0,
      isRemoteTyping: false,
      aiError: undefined,
    }));
  };

  const handleStartCall = (person: PersonProfile, callType: 'voice' | 'video') => {
    const liveStatus = presenceMap[person.index] ?? person.defaultStatus;
    if (liveStatus === 'Offline') {
      setCallState({ open: true, person, callType, outcome: 'unavailable' });
      return;
    }
    setCallState({ open: true, person, callType, outcome: 'ringing' });
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'call:start',
          partnerIndex: person.index,
          callType,
        }),
      );
    } else {
      setTimeout(() => {
        setCallState((prev) => (prev.open ? { ...prev, outcome: 'no_answer' } : prev));
      }, 5000);
    }
  };

  const handleHangupCall = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'call:hangup' }));
    }
    setCallState((prev) => ({ ...prev, open: false }));
  };

  // Requirement 4: Check registration & activation ONLY at the withdrawal stage
  const handleOpenWithdraw = () => {
    if (accountState.accountStatus !== 'active') {
      setWithdrawRegOpen(true);
      return;
    }
    setWithdrawOpen(true);
  };

  const handleSubmitWithdrawal = async (params: {
    amount: number;
    network: MobileNetwork;
    phone: string;
  }) => {
    const withdrawalId = `wd_${(accountState.sessionId || 'acct').slice(0, 10)}_${Date.now()}`;
    const resp = await guestFetch('/api/withdrawals/process', {
      method: 'POST',
      body: JSON.stringify({
        withdrawalId,
        amount: params.amount,
        network: params.network,
        phone: params.phone,
      }),
    });
    const data = (await resp.json()) as {
      status: 'pending' | 'completed' | 'failed';
      providerConfigured: boolean;
      message?: string;
      error?: string;
      state?: GuestAccountState;
    };

    if (data.state) {
      setAccountState(data.state);
    }
    void refreshVerifiedFeed();

    if (!resp.ok && resp.status >= 400 && resp.status < 500) {
      throw new Error(data.error || 'Ombi la kutoa pesa limekataliwa.');
    }

    return {
      status: data.status,
      providerConfigured: Boolean(data.providerConfigured),
      message:
        data.message ||
        'Ombi limehifadhiwa (Pending) likisubiri uthibitisho wa mtoa huduma wa malipo.',
    };
  };

  const visiblePeople = useMemo(
    () => peopleOrder.slice(0, Math.min(VISIBLE_PEOPLE_COUNT, PEOPLE_POOL.length)).map((i) => PEOPLE_POOL[i]),
    [peopleOrder],
  );

  const combinedTransactions = useMemo(() => {
    const own = accountState.transactions.map((t) => ({
      id: t.id,
      kind: t.kind,
      recipient: 'Akaunti Yako',
      title: t.title,
      amount: t.amount,
      status: t.status,
      createdAtMs: t.createdAtMs,
    }));
    const seen = new Set(own.map((t) => t.id));
    const merged = [...own, ...verifiedFeed.filter((t) => !seen.has(t.id))];
    return merged.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [accountState.transactions, verifiedFeed]);

  const totalEarnings = accountState.totalEarnings;
  const currentBalance = accountState.currentBalance;
  const withdrawnAmount = accountState.withdrawnAmount;
  const accountStatus: AccountStatus = accountState.accountStatus;

  return (
    <>
      <main className="wrap">
        <header className="header">
          <div className="brandrow">
            <div className="logo" aria-label={siteConfig.brand.name} />
            <div className="brand">
              <h1>{siteConfig.brand.name}</h1>
              <div className="tag">{siteConfig.brand.tagline}</div>
            </div>
            <div className="online">
              <i />
              <span className="onlineCount">{onlineCounter}</span> online
            </div>
          </div>

          <div className="actions">
            <button
              className="action install"
              type="button"
              onClick={() => setInstallOpen(true)}
            >
              <span className="miniLogo" aria-label={siteConfig.brand.name} />
              Install App
            </button>
            <button
              className="action care"
              type="button"
              onClick={() => setCareOpen(true)}
            >
              <span>♧</span>Customer Care
            </button>
          </div>
        </header>

        <WelcomeBanner onOpenCustomerCare={() => setCareOpen(true)} />

        <section className="stats">
          <div className="stat s1">
            <div className="icon">↗</div>
            <div className="statTitle">Mapato Yote (Net Profit)</div>
            <div className="statValue">{formatTZS(totalEarnings)}</div>
            <div className="statSub">Jumla kuu ya mapato tangu uanze</div>
          </div>

          <div className="stat s2">
            <div className="icon">▣</div>
            <div className="statTitle">Salio la Sasa (Current Balance)</div>
            <div className="statValue">{formatTZS(currentBalance)}</div>
            <button
              className="withdraw"
              type="button"
              onClick={handleOpenWithdraw}
            >
              Toa Pesa
            </button>
          </div>

          <div className="stat s3">
            <div className="icon">↓</div>
            <div className="statTitle">Pesa Iliyotolewa (Withdrawn)</div>
            <div className="statValue">{formatTZS(withdrawnAmount)}</div>
            <div className="statSub">Jumla ya pesa ambazo tayari umeshatoa</div>
          </div>
        </section>

        {accountStatus === 'active' ? (
          <button className="open" type="button" disabled aria-disabled="true">
            ✓ Account active
          </button>
        ) : accountStatus === 'pending_verification' ? (
          <a
            className="open pending"
            href={siteConfig.registration.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleRegistrationClick}
          >
            ⏳ Pending Verification — Fungua Usajili (Jisajili)
          </a>
        ) : accountStatus === 'suspended' ? (
          <button className="open suspended" type="button" onClick={() => setCareOpen(true)}>
            ⚠ Account Suspended — Wasiliana na Huduma kwa Wateja
          </button>
        ) : (
          <a
            className="open"
            href={siteConfig.registration.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleRegistrationClick}
          >
            Jisajili / Fungua Akaunti (Account Inactive)
          </a>
        )}

        {activationNotice && (
          <div
            className="box"
            style={{ marginTop: 10, padding: '12px 16px', fontSize: 13, color: '#ffc533' }}
          >
            {activationNotice}
          </div>
        )}

        <section className="people">
          <h2>Wazungu</h2>
          <p>Waliopo mtandaoni hujibu chati na malipo hutolewa. Wasiokuwepo hawajibu.</p>
          <div className="personList" id="people">
            {visiblePeople.map((p) => {
              const status = presenceMap[p.index] ?? p.defaultStatus;
              const isOffline = status === 'Offline';
              return (
                <article
                  key={p.index}
                  className={`person ${isOffline ? 'offline' : ''}`}
                  data-person-index={p.index}
                >
                  <div className="avatarWrap">
                    <PersonAvatar person={p} />
                    <span className="dot" />
                  </div>
                  <div className="pname">
                    {p.flag} {p.name}, {p.age}
                  </div>
                  <div className="country">
                    {p.country} • <b>{status}</b>
                  </div>
                  <div className="pay">{p.rateLabel}</div>
                  <div className="btns">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleOpenChatDuration(p)}
                    >
                      ▢ Chat
                    </button>
                    <button
                      type="button"
                      className="btn voice"
                      onClick={() => handleStartCall(p, 'voice')}
                    >
                      ♧ Voice Call
                    </button>
                    <button
                      type="button"
                      className="btn video"
                      onClick={() => handleStartCall(p, 'video')}
                    >
                      ▣ Video Call
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="box support">
          <h2>Huduma kwa Wateja</h2>
          <p>Una swali au changamoto? Wasiliana nasi moja kwa moja.</p>
          <a
            className="wa"
            href={siteConfig.support.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯ WhatsApp: {siteConfig.support.whatsappDisplay}
          </a>
          <a
            className="supportBtn"
            href={siteConfig.whatsapp.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯ Channel ya WhatsApp
          </a>
          <a
            className="supportBtn"
            href={siteConfig.whatsapp.groupUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯ Group la WhatsApp
          </a>
          <button
            type="button"
            className="smsBtn"
            disabled
            title="Namba ya WhatsApp haitumiki kwa SMS."
          >
            ▢ SMS: Haijaunganishwa (Tumia WhatsApp)
          </button>
        </section>

        <section className="box recentTransactionsBox">
          <h2>Miamala ya Hivi Karibuni</h2>
          {combinedTransactions.length > 0 ? (
            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {combinedTransactions.map((tx) => (
                <div className="tx" key={tx.id}>
                  <b>
                    {tx.kind === 'reward' ? '+' : '-'}
                    {formatTZS(tx.amount)}
                  </b>{' '}
                  · {tx.recipient} · {tx.title} • <span>{tx.status}</span> ·{' '}
                  <span style={{ color: '#89999e' }}>
                    {new Date(tx.createdAtMs).toLocaleString('sw-TZ')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: '#89999e', margin: '6px 0 0' }}>
              Bado hakuna miamala iliyothibitishwa. Ukimaliza chat au kutoa pesa, miamala halisi
              itaonekana hapa.
            </p>
          )}
        </section>

        <section className="box reviewsBox">
          <div className="reviewHead">
            <div>
              <h2>Rating na Maoni ya Watumiaji</h2>
              <p>Maoni halisi kutoka kwa waliotumia {siteConfig.brand.name}</p>
            </div>
            <div className="ratingSummary">
              <strong>4.7</strong>
              <span>★★★★★</span>
              <small>305+ maoni</small>
            </div>
          </div>
          <div id="reviews">
            {USER_REVIEWS.map((r, i) => (
              <div className="review" key={`review_${i}`}>
                <div className="reviewtop">
                  <div className="initial">{r.initial}</div>
                  <div>
                    <b>{r.name}</b>
                    <div style={{ color: '#89999e', fontSize: 12, marginTop: 2 }}>{r.city}</div>
                  </div>
                  <span className="stars">{r.stars}</span>
                </div>
                <p>{r.comment}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="installBox">
          <h2>Weka {siteConfig.brand.name} kwenye simu yako</h2>
          <p>
            Gusa hapa chini ili app iweke kwenye home screen — kuingia kwa haraka muda wowote.
          </p>
          <button
            className="installBtn"
            id="installBottomBtn"
            type="button"
            onClick={() => setInstallOpen(true)}
          >
            ◉ Install App
          </button>
        </section>

        <div className="footer">
          {siteConfig.brand.name} — {siteConfig.brand.tagline}
        </div>
      </main>

      <CustomerCareModal open={careOpen} onClose={() => setCareOpen(false)} />

      <InstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        accountStatus={accountStatus}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onTriggerInstall={install}
        onMarkRegistrationClick={handleRegistrationClick}
      />

      <WithdrawRegistrationModal
        open={withdrawRegOpen}
        currentBalance={currentBalance}
        accountStatus={accountStatus}
        activationCode={accountState.activationCode}
        onClose={() => setWithdrawRegOpen(false)}
        onMarkRegistrationClick={handleRegistrationClick}
        onCheckActivation={handleCheckActivationStatus}
      />

      <WithdrawModal
        open={withdrawOpen}
        availableBalance={currentBalance}
        onClose={() => setWithdrawOpen(false)}
        onSubmitWithdrawal={handleSubmitWithdrawal}
      />

      <CallModal
        open={callState.open}
        person={callState.person}
        liveStatus={
          callState.person
            ? presenceMap[callState.person.index] ?? callState.person.defaultStatus
            : 'Offline'
        }
        callType={callState.callType}
        callOutcome={callState.outcome}
        onHangup={handleHangupCall}
      />

      <ChatDurationModal
        open={Boolean(durationModalPerson)}
        person={durationModalPerson}
        onClose={() => setDurationModalPerson(null)}
        onSelectDuration={handleSelectDuration}
      />

      <ChatSessionModal
        open={chatState.open}
        person={chatState.person}
        liveStatus={
          chatState.person
            ? presenceMap[chatState.person.index] ?? chatState.person.defaultStatus
            : 'Offline'
        }
        isOfflineSession={chatState.isOfflineSession}
        secondsLeft={chatState.secondsLeft}
        messages={chatState.messages}
        isRemoteTyping={chatState.isRemoteTyping}
        aiError={chatState.aiError}
        onBack={handleCloseChat}
        onSendMessage={handleSendMessage}
      />

      <RewardConfirmationModal
        open={rewardModal.open}
        rewardAmount={rewardModal.rewardAmount}
        minutes={rewardModal.minutes}
        errorMessage={rewardModal.errorMessage}
        onClose={() => setRewardModal((prev) => ({ ...prev, open: false }))}
      />

      {popupTx && !chatState.open && !callState.open && !withdrawOpen && !withdrawRegOpen && (
        <div
          className={`txPopup ${popupTx.visible ? 'visible' : ''} ${isPopupDragging ? 'dragging' : ''}`}
          role="status"
          aria-live="polite"
          style={{
            transform: popupTx.visible
              ? `translate(calc(-50% + ${popupDragX}px), 0)`
              : `translate(calc(-50% + ${popupTx.exitOffsetX}px), -18px)`,
            opacity: popupTx.visible
              ? Math.max(0.25, 1 - Math.abs(popupDragX) / 180)
              : 0,
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('.txPopupClose')) return;
            clearTimeout(popupTimersRef.current.hide);
            popupSwipeRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              currentX: 0,
              lockedAxis: null,
            };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore pointer capture issues
            }
            setIsPopupDragging(true);
          }}
          onPointerMove={(e) => {
            const swipe = popupSwipeRef.current;
            if (swipe.pointerId !== e.pointerId) return;
            const dx = e.clientX - swipe.startX;
            const dy = e.clientY - swipe.startY;
            if (!swipe.lockedAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
              swipe.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
            }
            if (swipe.lockedAxis === 'x') {
              swipe.currentX = dx;
              setPopupDragX(dx);
            }
          }}
          onPointerUp={(e) => {
            const swipe = popupSwipeRef.current;
            if (swipe.pointerId !== e.pointerId) return;
            swipe.pointerId = null;
            setIsPopupDragging(false);
            if (Math.abs(swipe.currentX) >= 45) {
              dismissPopupNow(swipe.currentX < 0 ? 'left' : 'right');
            } else {
              setPopupDragX(0);
              popupTimersRef.current.hide = setTimeout(() => {
                if (popupControlRef.current.active) {
                  dismissPopupNow();
                }
              }, 1500);
            }
          }}
          onPointerCancel={() => {
            popupSwipeRef.current.pointerId = null;
            setIsPopupDragging(false);
            setPopupDragX(0);
            popupTimersRef.current.hide = setTimeout(() => {
              if (popupControlRef.current.active) {
                dismissPopupNow();
              }
            }, 1500);
          }}
        >
          <div className="txPopupIcon">✓</div>
          <div className="txPopupText">
            <div>
              <b>{popupTx.recipient}</b> · <b>{formatTZS(popupTx.amount)}</b>
            </div>
            <div className="txPopupMeta">
              Ametoa pesa ({popupTx.network}) • {popupTx.status}
            </div>
          </div>
          <button
            type="button"
            className="txPopupClose"
            aria-label="Funga taarifa"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              dismissPopupNow();
            }}
          >
            ×
          </button>
        </div>
      )}

      {!isNetworkOnline && (
        <div
          style={{
            position: 'fixed',
            bottom: 14,
            left: 14,
            zIndex: 10008,
            background: '#f59e0b',
            color: '#172329',
            padding: '8px 14px',
            borderRadius: 12,
            fontSize: 12,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}
        >
          Huna mtandao (Offline Mode) — Baadhi ya huduma zinahitaji intaneti.
        </div>
      )}
    </>
  );
}
