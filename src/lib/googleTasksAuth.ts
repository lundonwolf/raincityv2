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

// Strictly in-memory OAuth access token cache (NEVER persisted to localStorage/sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let isSigningInForWorkspace = false;
const tokenListeners = new Set<(token: string | null) => void>();

function notifyTokenListeners() {
  for (const listener of tokenListeners) {
    listener(cachedWorkspaceAccessToken);
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user && !isSigningInForWorkspace) {
    if (cachedWorkspaceAccessToken !== null) {
      cachedWorkspaceAccessToken = null;
      notifyTokenListeners();
    }
  }
});

export function getGoogleWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function clearGoogleWorkspaceAccessToken(): void {
  if (cachedWorkspaceAccessToken !== null) {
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

/**
 * Initiates interactive Google Sign-In via Firebase Auth requesting Google Tasks + Calendar scopes,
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
    notifyTokenListeners();
    return {
      user: result.user,
      accessToken: cachedWorkspaceAccessToken,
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
