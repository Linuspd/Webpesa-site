export type AccountStatus = 'inactive' | 'pending_verification' | 'active' | 'suspended';

export interface GuestTransactionItem {
  id: string;
  kind: 'reward' | 'withdrawal';
  title: string;
  amount: number;
  status: string;
  createdAtMs: number;
}

export interface GuestAccountState {
  sessionId: string;
  activationCode: string;
  isRegistered: boolean;
  accountStatus: AccountStatus;
  totalEarnings: number;
  currentBalance: number;
  withdrawnAmount: number;
  transactions: GuestTransactionItem[];
}

const GUEST_TOKEN_KEY = 'webpesa_guest_token_v1';

export function getStoredGuestToken(): string | null {
  try {
    return localStorage.getItem(GUEST_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveStoredGuestToken(token: string): void {
  try {
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export async function initOrRestoreGuestSession(forceFresh = false): Promise<{
  guestToken: string;
  state: GuestAccountState;
}> {
  const existingToken = forceFresh ? null : getStoredGuestToken();
  const headers: Record<string, string> = {};
  if (existingToken) {
    headers.Authorization = `Guest ${existingToken}`;
  }
  const resp = await fetch('/api/guest/session', { headers });
  if (!resp.ok) {
    throw new Error('Imeshindwa kuanzisha kikao cha muda cha WebPesa.');
  }
  const data = (await resp.json()) as { guestToken: string } & GuestAccountState;
  saveStoredGuestToken(data.guestToken);
  return {
    guestToken: data.guestToken,
    state: {
      sessionId: data.sessionId,
      activationCode: data.activationCode,
      isRegistered: Boolean(data.isRegistered),
      accountStatus: data.accountStatus || 'inactive',
      totalEarnings: Number(data.totalEarnings) || 0,
      currentBalance: Number(data.currentBalance) || 0,
      withdrawnAmount: Number(data.withdrawnAmount) || 0,
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
    },
  };
}

export async function guestFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const makeRequest = async (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set('Authorization', `Guest ${token}`);
    }
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(input, { ...init, headers });
  };

  let resp = await makeRequest(getStoredGuestToken());
  if (resp.status === 401) {
    try {
      const refreshed = await initOrRestoreGuestSession(true);
      resp = await makeRequest(refreshed.guestToken);
    } catch {
      // return original 401 response if refresh fails
    }
  }
  return resp;
}
