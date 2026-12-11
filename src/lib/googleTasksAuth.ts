import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { GOOGLE_CALENDAR_SCOPES } from '../utils/googleCalendarHelpers';
import { GOOGLE_GMAIL_SCOPES } from '../utils/gmailHelpers';
import { GOOGLE_TASKS_SCOPES } from '../utils/googleTasksHelpers';

export const GOOGLE_WORKSPACE_SCOPES = [
  ...GOOGLE_TASKS_SCOPES,
  ...GOOGLE_CALENDAR_SCOPES,
  ...GOOGLE_GMAIL_SCOPES,
] as const;

// Dedicated GoogleAuthProvider configured with combined Workspace scopes (Tasks + Calendar + Gmail)
// while reusing existing Firebase Auth without calling initializeApp again.
const googleWorkspaceProvider = new GoogleAuthProvider();
for (const scope of GOOGLE_WORKSPACE_SCOPES) {
  googleWorkspaceProvider.addScope(scope);
}
googleWorkspaceProvider.setCustomParameters({ prompt: 'select_account' });

// Strictly in-memory OAuth access token caches (NEVER persisted to localStorage/sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let cachedGmailAccessToken: string | null = null;
let isSigningInForWorkspace = false;
const tokenListeners = new Set<(token: string | null) => void>();
const gmailTokenListeners = new Set<(token: string | null) => void>();

function notifyTokenListeners() {
  for (const listener of tokenListeners) {
    listener(cachedWorkspaceAccessToken);
  }
  const effectiveGmailToken = cachedGmailAccessToken ?? cachedWorkspaceAccessToken;
  for (const listener of gmailTokenListeners) {
    listener(effectiveGmailToken);
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user && !isSigningInForWorkspace) {
    if (cachedWorkspaceAccessToken !== null || cachedGmailAccessToken !== null) {
      cachedWorkspaceAccessToken = null;
      cachedGmailAccessToken = null;
      notifyTokenListeners();
    }
  }
});

export function getGoogleWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function getGoogleGmailAccessToken(): string | null {
  return cachedGmailAccessToken ?? cachedWorkspaceAccessToken;
}

export function clearGoogleWorkspaceAccessToken(): void {
  if (cachedWorkspaceAccessToken !== null || cachedGmailAccessToken !== null) {
    cachedWorkspaceAccessToken = null;
    cachedGmailAccessToken = null;
    notifyTokenListeners();
  }
}

export function clearGoogleGmailAccessToken(): void {
  if (cachedGmailAccessToken !== null || cachedWorkspaceAccessToken !== null) {
    cachedGmailAccessToken = null;
    cachedWorkspaceAccessToken = null;
    notifyTokenListeners();
  }
}

export function subscribeGoogleWorkspaceToken(
  listener: (token: string | null) => void,
): () => void {
  tokenListeners.add(listener);
  listener(cachedWorkspaceAccessToken);
  return () => {
    tokenListeners.delete(listener);
  };
}

export function subscribeGoogleGmailToken(
  listener: (token: string | null) => void,
): () => void {
  gmailTokenListeners.add(listener);
  listener(cachedGmailAccessToken ?? cachedWorkspaceAccessToken);
  return () => {
    gmailTokenListeners.delete(listener);
  };
}

/**
 * Initiates interactive Google Sign-In via Firebase Auth requesting Google Tasks + Calendar + Gmail scopes,
 * caching the OAuth access token strictly in memory.
 */
export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningInForWorkspace = true;
  try {
    const result = await signInWithPopup(auth, googleWorkspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedWorkspaceAccessToken = credential?.accessToken ?? null;
    if (cachedWorkspaceAccessToken) {
      cachedGmailAccessToken = cachedWorkspaceAccessToken;
    }
    notifyTokenListeners();
    return {
      user: result.user,
      accessToken: cachedWorkspaceAccessToken,
    };
  } finally {
    isSigningInForWorkspace = false;
  }
}

/**
 * Dedicated least-privilege Gmail connection requesting ONLY `gmail.send` with explicit consent
 * so connecting Gmail from the Bookings tab or confirmation dialogs never gets blocked by
 * unrelated Calendar/Tasks scopes or skipped consent screens.
 */
export async function connectGoogleGmail(loginHint?: string): Promise<{
  user: User;
  accessToken: string;
}> {
  const gmailProvider = new GoogleAuthProvider();
  for (const scope of GOOGLE_GMAIL_SCOPES) {
    gmailProvider.addScope(scope);
  }
  const params: Record<string, string> = {
    prompt: 'select_account consent',
    include_granted_scopes: 'true',
  };
  if (loginHint && loginHint.trim()) {
    params.login_hint = loginHint.trim();
  }
  gmailProvider.setCustomParameters(params);

  isSigningInForWorkspace = true;
  try {
    const result = await signInWithPopup(auth, gmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken ?? null;
    if (!token) {
      throw new Error(
        'Google Sign-In finished, but Gmail sending permission was not granted. Please approve the Gmail permission checkbox and try again.',
      );
    }
    cachedGmailAccessToken = token;
    notifyTokenListeners();
    return {
      user: result.user,
      accessToken: token,
    };
  } finally {
    isSigningInForWorkspace = false;
  }
}

// Backwards-compatible aliases used by Tasks UI & AdminConsole
export const getGoogleTasksAccessToken = getGoogleWorkspaceAccessToken;
export const clearGoogleTasksAccessToken = clearGoogleWorkspaceAccessToken;
export const subscribeGoogleTasksToken = subscribeGoogleWorkspaceToken;
export const signInWithGoogleTasks = signInWithGoogleWorkspace;
