import {
  formatDateKeyToTasksDue,
  isTasksAuthErrorStatus,
  type GoogleTaskItem,
  type GoogleTaskList,
} from '../utils/googleTasksHelpers';

const TASKS_API_BASE = 'https://tasks.googleapis.com/tasks/v1';

export class GoogleTasksApiError extends Error {
  status: number;
  isAuthError: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleTasksApiError';
    this.status = status;
    this.isAuthError = isTasksAuthErrorStatus(status);
  }
}

async function tasksRequest<T>(
  accessToken: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${TASKS_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const apiMsg =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      parsed.error &&
      typeof (parsed.error as { message?: unknown }).message === 'string'
        ? (parsed.error as { message: string }).message
        : `Google Tasks request failed (HTTP ${response.status}).`;
    throw new GoogleTasksApiError(apiMsg, response.status);
  }

  return parsed as T;
}

export async function listGoogleTaskLists(accessToken: string): Promise<GoogleTaskList[]> {
  const data = await tasksRequest<{ items?: GoogleTaskList[] }>(
    accessToken,
    '/users/@me/lists?maxResults=50',
  );
  return Array.isArray(data?.items) ? data.items : [];
}

export async function createGoogleTaskList(
  accessToken: string,
  title: string,
): Promise<GoogleTaskList> {
  const cleanTitle = title.trim().slice(0, 120);
  if (!cleanTitle) {
    throw new Error('Task list title is required.');
  }
  return tasksRequest<GoogleTaskList>(accessToken, '/users/@me/lists', {
    method: 'POST',
    body: JSON.stringify({ title: cleanTitle }),
  });
}

export async function listGoogleTasks(
  accessToken: string,
  taskListId: string,
): Promise<GoogleTaskItem[]> {
  const encodedList = encodeURIComponent(taskListId);
  const data = await tasksRequest<{ items?: GoogleTaskItem[] }>(
    accessToken,
    `/lists/${encodedList}/tasks?showCompleted=true&showHidden=true&maxResults=100`,
  );
  return Array.isArray(data?.items) ? data.items : [];
}

export async function createGoogleTask(
  accessToken: string,
  taskListId: string,
  input: { title: string; notes?: string; dueDateKey?: string },
): Promise<GoogleTaskItem> {
  const cleanTitle = input.title.trim().slice(0, 200);
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }
  const encodedList = encodeURIComponent(taskListId);
  const payload: Record<string, string> = {
    title: cleanTitle,
  };
  const cleanNotes = (input.notes ?? '').trim().slice(0, 4000);
  if (cleanNotes) {
    payload.notes = cleanNotes;
  }
  const due = formatDateKeyToTasksDue(input.dueDateKey);
  if (due) {
    payload.due = due;
  }
  return tasksRequest<GoogleTaskItem>(accessToken, `/lists/${encodedList}/tasks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateGoogleTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
  patch: {
    title?: string;
    notes?: string;
    dueDateKey?: string | null;
    status?: 'needsAction' | 'completed';
  },
): Promise<GoogleTaskItem> {
  const encodedList = encodeURIComponent(taskListId);
  const encodedTask = encodeURIComponent(taskId);
  const payload: Record<string, string | null> = {};

  if (patch.title !== undefined) {
    const cleanTitle = patch.title.trim().slice(0, 200);
    if (!cleanTitle) throw new Error('Task title cannot be empty.');
    payload.title = cleanTitle;
  }
  if (patch.notes !== undefined) {
    payload.notes = patch.notes.trim().slice(0, 4000);
  }
  if (patch.dueDateKey !== undefined) {
    payload.due = patch.dueDateKey ? (formatDateKeyToTasksDue(patch.dueDateKey) ?? null) : null;
  }
  if (patch.status !== undefined) {
    payload.status = patch.status;
    payload.completed = patch.status === 'completed' ? new Date().toISOString() : null;
  }

  return tasksRequest<GoogleTaskItem>(
    accessToken,
    `/lists/${encodedList}/tasks/${encodedTask}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteGoogleTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
): Promise<void> {
  const encodedList = encodeURIComponent(taskListId);
  const encodedTask = encodeURIComponent(taskId);
  await tasksRequest<void>(accessToken, `/lists/${encodedList}/tasks/${encodedTask}`, {
    method: 'DELETE',
  });
}

export async function clearCompletedGoogleTasks(
  accessToken: string,
  taskListId: string,
): Promise<void> {
  const encodedList = encodeURIComponent(taskListId);
  await tasksRequest<void>(accessToken, `/lists/${encodedList}/clear`, {
    method: 'POST',
  });
}
