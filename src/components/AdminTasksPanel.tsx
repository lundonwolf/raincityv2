import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Circle,
  ClipboardList,
  Edit3,
  FolderPlus,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import type { BookingRecord } from '../data/scooterData';
import {
  clearGoogleTasksAccessToken,
  signInWithGoogleTasks,
  subscribeGoogleTasksToken,
} from '../lib/googleTasksAuth';
import {
  GoogleTasksApiError,
  clearCompletedGoogleTasks,
  createGoogleTask,
  createGoogleTaskList,
  deleteGoogleTask,
  listGoogleTaskLists,
  listGoogleTasks,
  updateGoogleTask,
} from '../services/googleTasksService';
import { formatBookingDate } from '../utils/bookingDates';
import { BOOKING_STATUS_LABELS, isActiveBookingStatus } from '../utils/bookingStatus';
import {
  buildTaskDraftFromBooking,
  filterAndSortGoogleTasks,
  formatTasksDueDisplay,
  parseTasksDueToDateKey,
  type GoogleTaskDraft,
  type GoogleTaskFilter,
  type GoogleTaskItem,
  type GoogleTaskList,
} from '../utils/googleTasksHelpers';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminTasksPanelProps {
  bookings: BookingRecord[];
  initialBookingForTask?: BookingRecord | null;
  onConsumeInitialBooking?: () => void;
  onNotify: (msg: string) => void;
}

type PendingTaskAction =
  | {
      type: 'create_list';
      listTitle: string;
    }
  | {
      type: 'create_task';
      taskListId: string;
      taskListTitle: string;
      draft: GoogleTaskDraft;
      sourceBookingRef?: string;
    }
  | {
      type: 'update_task';
      taskListId: string;
      taskListTitle: string;
      taskId: string;
      previousTitle: string;
      draft: GoogleTaskDraft;
    }
  | {
      type: 'toggle_status';
      taskListId: string;
      taskListTitle: string;
      task: GoogleTaskItem;
      nextStatus: 'needsAction' | 'completed';
    }
  | {
      type: 'delete_task';
      taskListId: string;
      taskListTitle: string;
      task: GoogleTaskItem;
    }
  | {
      type: 'clear_completed';
      taskListId: string;
      taskListTitle: string;
      completedCount: number;
    };

export function AdminTasksPanel({
  bookings,
  initialBookingForTask = null,
  onConsumeInitialBooking,
  onNotify,
}: AdminTasksPanelProps) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [loadingLists, setLoadingLists] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Filters & search
  const [filter, setFilter] = useState<GoogleTaskFilter>('open');
  const [searchQuery, setSearchQuery] = useState('');

  // Create new list form
  const [showNewListForm, setShowNewListForm] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');

  // Create new task form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Inline edit task form
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<GoogleTaskDraft>({
    title: '',
    notes: '',
    dueDateKey: '',
  });

  // Centralized confirmation modal state (mandatory for every mutating/destructive Google Tasks call)
  const [pendingAction, setPendingAction] = useState<PendingTaskAction | null>(null);
  const [executingAction, setExecutingAction] = useState(false);

  // Keep queued booking until connected and a task list is available
  const [queuedBooking, setQueuedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    return subscribeGoogleTasksToken((token) => {
      setAccessToken(token);
      if (!token) {
        setTaskLists([]);
        setSelectedListId('');
        setTasks([]);
        setEditingTaskId(null);
      }
    });
  }, []);

  useEffect(() => {
    if (initialBookingForTask) {
      setQueuedBooking(initialBookingForTask);
      onConsumeInitialBooking?.();
    }
  }, [initialBookingForTask, onConsumeInitialBooking]);

  const handleApiError = useCallback((err: unknown, fallbackMessage: string) => {
    if (err instanceof GoogleTasksApiError && err.isAuthError) {
      clearGoogleTasksAccessToken();
      setErrorMessage(
        'Your Google Tasks authorization expired or lacked permission. Please sign in with Google again to reconnect.',
      );
      return;
    }
    setErrorMessage(err instanceof Error ? err.message : fallbackMessage);
  }, []);

  const loadTasksForList = useCallback(
    async (token: string, listId: string) => {
      if (!listId) {
        setTasks([]);
        return;
      }
      setLoadingTasks(true);
      setErrorMessage('');
      try {
        const items = await listGoogleTasks(token, listId);
        setTasks(items);
      } catch (err) {
        handleApiError(err, 'Failed to load tasks from Google Tasks.');
      } finally {
        setLoadingTasks(false);
      }
    },
    [handleApiError],
  );

  const loadTaskLists = useCallback(
    async (token: string, preferredListId?: string) => {
      setLoadingLists(true);
      setErrorMessage('');
      try {
        const lists = await listGoogleTaskLists(token);
        setTaskLists(lists);
        const targetId =
          preferredListId && lists.some((list) => list.id === preferredListId)
            ? preferredListId
            : selectedListId && lists.some((list) => list.id === selectedListId)
              ? selectedListId
              : (lists[0]?.id ?? '');
        setSelectedListId(targetId);
        if (targetId) {
          await loadTasksForList(token, targetId);
        } else {
          setTasks([]);
        }
      } catch (err) {
        handleApiError(err, 'Failed to load Google Task lists.');
      } finally {
        setLoadingLists(false);
      }
    },
    [handleApiError, loadTasksForList, selectedListId],
  );

  useEffect(() => {
    if (accessToken) {
      void loadTaskLists(accessToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const selectedList = useMemo(
    () => taskLists.find((list) => list.id === selectedListId) ?? null,
    [taskLists, selectedListId],
  );

  // If a booking was queued from the Bookings tab, automatically open the confirmation modal once connected & ready
  useEffect(() => {
    if (queuedBooking && accessToken && selectedList && !pendingAction) {
      const draft = buildTaskDraftFromBooking(queuedBooking);
      setPendingAction({
        type: 'create_task',
        taskListId: selectedList.id,
        taskListTitle: selectedList.title,
        draft,
        sourceBookingRef: queuedBooking.referenceId,
      });
      setQueuedBooking(null);
    }
  }, [queuedBooking, accessToken, selectedList, pendingAction]);

  // Close confirmation dialog on Escape key when not executing
  useEffect(() => {
    if (!pendingAction) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !executingAction) {
        setPendingAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingAction, executingAction]);

  const handleConnectGoogleTasks = async () => {
    setConnecting(true);
    setErrorMessage('');
    try {
      const { accessToken: freshToken } = await signInWithGoogleTasks();
      if (!freshToken) {
        setErrorMessage(
          'Google sign-in completed, but no Google Tasks access token was returned. Please grant Tasks permissions when prompted.',
        );
      } else {
        onNotify('Connected to Google Tasks.');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Google Tasks sign-in was cancelled or blocked.',
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectTasks = () => {
    clearGoogleTasksAccessToken();
    setPendingAction(null);
    setErrorMessage('');
    onNotify('Disconnected Google Tasks session.');
  };

  const handleSelectListChange = async (nextListId: string) => {
    setSelectedListId(nextListId);
    setEditingTaskId(null);
    if (accessToken && nextListId) {
      await loadTasksForList(accessToken, nextListId);
    }
  };

  const handleRefresh = async () => {
    if (!accessToken) return;
    await loadTaskLists(accessToken, selectedListId);
  };

  const handleQueueCreateList = (e: FormEvent) => {
    e.preventDefault();
    const clean = newListTitle.trim();
    if (!clean) {
      setErrorMessage('Enter a name for the new Google Task list.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_list',
      listTitle: clean,
    });
  };

  const handleQueueCreateTask = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedList) {
      setErrorMessage('Select or create a Google Task list first.');
      return;
    }
    const cleanTitle = newTaskTitle.trim();
    if (!cleanTitle) {
      setErrorMessage('Task title is required.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_task',
      taskListId: selectedList.id,
      taskListTitle: selectedList.title,
      draft: {
        title: cleanTitle,
        notes: newTaskNotes.trim(),
        dueDateKey: newTaskDueDate.trim(),
      },
    });
  };

  const handleQueueBookingAsTask = (booking: BookingRecord) => {
    if (!selectedList) {
      setErrorMessage('Select or create a Google Task list first.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_task',
      taskListId: selectedList.id,
      taskListTitle: selectedList.title,
      draft: buildTaskDraftFromBooking(booking),
      sourceBookingRef: booking.referenceId,
    });
  };

  const openTaskEditor = (task: GoogleTaskItem) => {
    setEditingTaskId(task.id);
    setEditDraft({
      title: task.title,
      notes: task.notes ?? '',
      dueDateKey: parseTasksDueToDateKey(task.due),
    });
    setErrorMessage('');
  };

  const handleQueueUpdateTask = (e: FormEvent, task: GoogleTaskItem) => {
    e.preventDefault();
    if (!selectedList) return;
    const cleanTitle = editDraft.title.trim();
    if (!cleanTitle) {
      setErrorMessage('Task title cannot be empty.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'update_task',
      taskListId: selectedList.id,
      taskListTitle: selectedList.title,
      taskId: task.id,
      previousTitle: task.title,
      draft: {
        title: cleanTitle,
        notes: editDraft.notes.trim(),
        dueDateKey: editDraft.dueDateKey.trim(),
      },
    });
  };

  const handleExecuteConfirmedAction = async () => {
    if (!pendingAction || !accessToken) return;
    setExecutingAction(true);
    setErrorMessage('');
    try {
      switch (pendingAction.type) {
        case 'create_list': {
          const created = await createGoogleTaskList(accessToken, pendingAction.listTitle);
          setNewListTitle('');
          setShowNewListForm(false);
          setPendingAction(null);
          await loadTaskLists(accessToken, created.id);
          onNotify(`Created Google Task list "${created.title}".`);
          break;
        }
        case 'create_task': {
          const created = await createGoogleTask(accessToken, pendingAction.taskListId, {
            title: pendingAction.draft.title,
            notes: pendingAction.draft.notes,
            dueDateKey: pendingAction.draft.dueDateKey,
          });
          if (!pendingAction.sourceBookingRef) {
            setNewTaskTitle('');
            setNewTaskDueDate('');
            setNewTaskNotes('');
          }
          setPendingAction(null);
          await loadTasksForList(accessToken, pendingAction.taskListId);
          onNotify(
            pendingAction.sourceBookingRef
              ? `Added booking ${pendingAction.sourceBookingRef} to "${pendingAction.taskListTitle}".`
              : `Added task "${created.title}" to Google Tasks.`,
          );
          break;
        }
        case 'update_task': {
          const updated = await updateGoogleTask(
            accessToken,
            pendingAction.taskListId,
            pendingAction.taskId,
            {
              title: pendingAction.draft.title,
              notes: pendingAction.draft.notes,
              dueDateKey: pendingAction.draft.dueDateKey || null,
            },
          );
          setEditingTaskId(null);
          setPendingAction(null);
          await loadTasksForList(accessToken, pendingAction.taskListId);
          onNotify(`Updated Google Task "${updated.title}".`);
          break;
        }
        case 'toggle_status': {
          const updated = await updateGoogleTask(
            accessToken,
            pendingAction.taskListId,
            pendingAction.task.id,
            {
              status: pendingAction.nextStatus,
            },
          );
          setPendingAction(null);
          await loadTasksForList(accessToken, pendingAction.taskListId);
          onNotify(
            pendingAction.nextStatus === 'completed'
              ? `Completed task "${updated.title}".`
              : `Reopened task "${updated.title}".`,
          );
          break;
        }
        case 'delete_task': {
          await deleteGoogleTask(accessToken, pendingAction.taskListId, pendingAction.task.id);
          if (editingTaskId === pendingAction.task.id) {
            setEditingTaskId(null);
          }
          setPendingAction(null);
          await loadTasksForList(accessToken, pendingAction.taskListId);
          onNotify(`Deleted task "${pendingAction.task.title}" from Google Tasks.`);
          break;
        }
        case 'clear_completed': {
          await clearCompletedGoogleTasks(accessToken, pendingAction.taskListId);
          setPendingAction(null);
          await loadTasksForList(accessToken, pendingAction.taskListId);
          onNotify(`Cleared completed tasks in "${pendingAction.taskListTitle}".`);
          break;
        }
      }
    } catch (err) {
      setPendingAction(null);
      handleApiError(err, 'Google Tasks operation failed.');
    } finally {
      setExecutingAction(false);
    }
  };

  const openCount = useMemo(
    () => tasks.filter((t) => !t.deleted && t.status === 'needsAction').length,
    [tasks],
  );
  const completedCount = useMemo(
    () => tasks.filter((t) => !t.deleted && t.status === 'completed').length,
    [tasks],
  );
  const visibleTasks = useMemo(
    () => filterAndSortGoogleTasks(tasks, filter, searchQuery),
    [tasks, filter, searchQuery],
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => isActiveBookingStatus(b.status)),
    [bookings],
  );

  // Disconnected / Needs Google Tasks OAuth state
  if (!accessToken) {
    return (
      <div className="space-y-6">
        <div className="rounded-[22px] cockpit-panel p-6 sm:p-8 max-w-[720px] space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-accent-soft">
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>GOOGLE WORKSPACE · TASKS SYNC</span>
            </div>
            <h2 className="text-2xl font-semibold text-ink">
              Connect Google Tasks for Repair Dispatch Checklists
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Manage your Google Task lists directly inside the Rain City Scooter admin console,
              push active mobile repair bookings with rider address and time window straight into a
              task list, and check off completed jobs on the road.
            </p>
          </div>

          {queuedBooking && (
            <div className="rounded-[14px] surface-inset border border-accent/35 p-4 text-xs text-ink space-y-1">
              <div className="font-mono text-[11px] text-accent-soft">BOOKING READY TO SYNC</div>
              <p className="font-semibold">
                {queuedBooking.referenceId} · {queuedBooking.riderName} ({queuedBooking.scooterModel})
              </p>
              <p className="text-ink-secondary">
                Sign in with Google below to review and confirm adding this booking to Google Tasks.
              </p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[12px] bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 px-4 py-3 text-xs"
            >
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-[12px] surface-inset p-3.5 space-y-1">
              <div className="font-semibold text-ink">In-Memory Session Token</div>
              <p className="text-ink-muted">
                Access tokens stay in memory for this session only and clear automatically on sign-out.
              </p>
            </div>
            <div className="rounded-[12px] surface-inset p-3.5 space-y-1">
              <div className="font-semibold text-ink">1-Click Booking Sync</div>
              <p className="text-ink-muted">
                Copy active bookings with address, phone, window, and mechanic notes into Google Tasks.
              </p>
            </div>
            <div className="rounded-[12px] surface-inset p-3.5 space-y-1">
              <div className="font-semibold text-ink">Confirmed Changes Only</div>
              <p className="text-ink-muted">
                Every task creation, edit, completion, or deletion asks for explicit confirmation first.
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <GoogleSignInButton
              onClick={handleConnectGoogleTasks}
              loading={connecting}
              label="Sign in with Google"
            />
            {queuedBooking && (
              <button
                type="button"
                onClick={() => setQueuedBooking(null)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
              >
                Cancel Queued Booking
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Task List Selector + Actions */}
      <div className="rounded-[20px] cockpit-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label
              htmlFor="google-task-list-select"
              className="block font-mono text-[10px] text-ink-muted"
            >
              GOOGLE TASK LIST
            </label>
            <select
              id="google-task-list-select"
              value={selectedListId}
              disabled={loadingLists || taskLists.length === 0}
              onChange={(e) => void handleSelectListChange(e.target.value)}
              className="min-h-[40px] min-w-[220px] px-3 py-1.5 rounded-[10px] input-inset text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {taskLists.length === 0 ? (
                <option value="">No task lists found</option>
              ) : (
                taskLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4 sm:pt-4">
            <button
              type="button"
              onClick={() => setShowNewListForm((prev) => !prev)}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
              {showNewListForm ? 'Close New List' : 'New List'}
            </button>

            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loadingLists || loadingTasks}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingLists || loadingTasks ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono text-[11px] text-ink-muted flex items-center gap-3">
            <span className="text-ink tabular-nums">{openCount} OPEN</span>
            <span>·</span>
            <span className="tabular-nums">{completedCount} COMPLETED</span>
          </div>
          <button
            type="button"
            onClick={handleDisconnectTasks}
            className="min-h-[38px] px-3 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
            Disconnect
          </button>
        </div>
      </div>

      {/* Inline New Task List Form */}
      {showNewListForm && (
        <form
          onSubmit={handleQueueCreateList}
          className="rounded-[18px] cockpit-panel text-ink p-5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1 space-y-1">
            <label htmlFor="new-task-list-title" className="text-xs font-semibold text-ink-secondary">
              New Google Task List Title
            </label>
            <input
              id="new-task-list-title"
              type="text"
              maxLength={120}
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="e.g., Seattle Mobile Repairs"
              className="w-full min-h-[42px] px-3.5 rounded-[10px] input-inset text-sm"
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Create List
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewListForm(false);
                setNewListTitle('');
              }}
              className="min-h-[42px] px-3 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 px-4 py-3 text-xs flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            aria-label="Dismiss Google Tasks error"
            className="text-rose-700 dark:text-rose-300 hover:opacity-80 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Add New Task + Push Active Bookings */}
        <div className="lg:col-span-5 space-y-6">
          {/* Add New Task Form */}
          <form
            onSubmit={handleQueueCreateTask}
            className="rounded-[20px] cockpit-panel text-ink p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <div className="font-mono text-[10px] text-ink-muted">NEW GOOGLE TASK</div>
              <h3 className="text-lg font-semibold text-ink">
                Add to {selectedList ? `"${selectedList.title}"` : 'Task List'}
              </h3>
            </div>

            <div className="space-y-1">
              <label htmlFor="new-google-task-title" className="text-xs font-semibold text-ink-secondary">
                Task Title
              </label>
              <input
                id="new-google-task-title"
                type="text"
                maxLength={200}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="e.g., Order 10x3 tubeless tires for Ninebot G2"
                className="w-full min-h-[42px] px-3.5 rounded-[10px] input-inset text-sm"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="new-google-task-due" className="text-xs font-semibold text-ink-secondary">
                Due Date (Optional)
              </label>
              <input
                id="new-google-task-due"
                type="date"
                value={newTaskDueDate}
                onChange={(e) => setNewTaskDueDate(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-[10px] input-inset text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="new-google-task-notes" className="text-xs font-semibold text-ink-secondary">
                Notes (Optional)
              </label>
              <textarea
                id="new-google-task-notes"
                rows={3}
                maxLength={4000}
                value={newTaskNotes}
                onChange={(e) => setNewTaskNotes(e.target.value)}
                placeholder="Parts needed, rider gate code, tools to pack..."
                className="w-full px-3.5 py-2.5 rounded-[10px] input-inset text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedList}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-[10px] os-cta-glow disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Task to Google Tasks
            </button>
          </form>

          {/* Active Repair Bookings Quick Push */}
          <div className="rounded-[20px] cockpit-panel p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-mono text-[10px] text-ink-muted">REPAIR DISPATCH BRIDGE</div>
                <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                  Push Active Booking to Tasks
                </h3>
              </div>
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                {activeBookings.length} ACTIVE
              </span>
            </div>

            {activeBookings.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No pending, confirmed, or ongoing repair bookings right now.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {activeBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="rounded-[14px] surface-inset p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-mono text-[11px] text-ink-muted flex flex-wrap items-center gap-2">
                        <span className="text-ink font-semibold">{booking.referenceId}</span>
                        <span>·</span>
                        <span>{BOOKING_STATUS_LABELS[booking.status].toUpperCase()}</span>
                        <span>·</span>
                        <span>{formatBookingDate(booking.bookingDate, booking.preferredDay)}</span>
                      </div>
                      <p className="text-xs font-semibold text-ink truncate">
                        {booking.riderName} — {booking.scooterModel}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {booking.preferredWindow} · {booking.address}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!selectedList}
                      onClick={() => handleQueueBookingAsTask(booking)}
                      className="min-h-[34px] px-3 py-1.5 rounded-[9px] os-glass-control disabled:opacity-50 text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      Queue Task
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Google Tasks List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'open', label: 'Open', count: openCount },
                  { id: 'completed', label: 'Completed', count: completedCount },
                  { id: 'all', label: 'All', count: openCount + completedCount },
                ] as { id: GoogleTaskFilter; label: string; count: number }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    filter === tab.id
                      ? 'os-cta-glow'
                      : 'surface-inset text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      filter === tab.id ? 'opacity-85' : 'text-ink-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}

              {completedCount > 0 && selectedList && (
                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      type: 'clear_completed',
                      taskListId: selectedList.id,
                      taskListTitle: selectedList.title,
                      completedCount,
                    })
                  }
                  className="min-h-[36px] px-3 py-1 rounded-[10px] surface-inset border border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Clear Completed ({completedCount})
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search Google Tasks"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks or notes..."
                className="w-full min-h-[38px] pl-9 pr-3 rounded-[10px] input-inset text-xs"
              />
            </div>
          </div>

          {loadingLists || loadingTasks ? (
            <div className="rounded-[20px] cockpit-panel p-10 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-accent-soft mx-auto" aria-hidden="true" />
              <p className="font-mono text-xs text-ink-muted">SYNCING GOOGLE TASKS</p>
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="rounded-[20px] cockpit-panel p-10 text-center space-y-2">
              <p className="text-sm font-medium text-ink">
                {searchQuery.trim()
                  ? 'No tasks match your search.'
                  : filter === 'completed'
                    ? 'No completed tasks in this list.'
                    : 'No open tasks in this list yet.'}
              </p>
              <p className="text-xs text-ink-muted">
                Add a repair task on the left or push an active booking straight into Google Tasks.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleTasks.map((task) => {
                const isCompleted = task.status === 'completed';
                const isEditing = editingTaskId === task.id;
                const dueLabel = formatTasksDueDisplay(task.due);

                return (
                  <article
                    key={task.id}
                    className={`rounded-[18px] cockpit-panel border p-4 sm:p-5 transition-colors ${
                      isEditing ? 'border-accent/60' : 'border-line'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleQueueUpdateTask(e, task)}
                        className="space-y-3"
                      >
                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-task-title-${task.id}`}
                            className="font-mono text-[10px] text-ink-muted"
                          >
                            TASK TITLE
                          </label>
                          <input
                            id={`edit-task-title-${task.id}`}
                            type="text"
                            maxLength={200}
                            value={editDraft.title}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, title: e.target.value }))
                            }
                            className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-task-due-${task.id}`}
                            className="font-mono text-[10px] text-ink-muted"
                          >
                            DUE DATE
                          </label>
                          <input
                            id={`edit-task-due-${task.id}`}
                            type="date"
                            value={editDraft.dueDateKey}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, dueDateKey: e.target.value }))
                            }
                            className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-task-notes-${task.id}`}
                            className="font-mono text-[10px] text-ink-muted"
                          >
                            NOTES
                          </label>
                          <textarea
                            id={`edit-task-notes-${task.id}`}
                            rows={4}
                            maxLength={4000}
                            value={editDraft.notes}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, notes: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-[10px] input-inset text-xs"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="min-h-[36px] px-3 py-1.5 rounded-[9px] os-glass-control text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="min-h-[36px] px-4 py-1.5 rounded-[9px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Review & Save
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            aria-label={
                              isCompleted
                                ? `Reopen task ${task.title}`
                                : `Mark task ${task.title} complete`
                            }
                            onClick={() => {
                              if (!selectedList) return;
                              setPendingAction({
                                type: 'toggle_status',
                                taskListId: selectedList.id,
                                taskListTitle: selectedList.title,
                                task,
                                nextStatus: isCompleted ? 'needsAction' : 'completed',
                              });
                            }}
                            className="mt-0.5 text-ink-muted hover:text-accent-soft transition-colors shrink-0 cursor-pointer"
                          >
                            {isCompleted ? (
                              <CheckCircle2
                                className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle className="w-5 h-5" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4
                                className={`text-sm font-semibold break-words ${
                                  isCompleted
                                    ? 'line-through text-ink-muted'
                                    : 'text-ink'
                                }`}
                              >
                                {task.title}
                              </h4>
                              {dueLabel && (
                                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-accent-soft">
                                  <Calendar className="w-3 h-3" aria-hidden="true" />
                                  {dueLabel}
                                </span>
                              )}
                            </div>

                            {task.notes && (
                              <p className="text-xs text-ink-muted whitespace-pre-line break-words leading-relaxed">
                                {task.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={`Edit task ${task.title}`}
                            onClick={() => openTaskEditor(task)}
                            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[9px] os-glass-control cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete task ${task.title}`}
                            onClick={() => {
                              if (!selectedList) return;
                              setPendingAction({
                                type: 'delete_task',
                                taskListId: selectedList.id,
                                taskListTitle: selectedList.title,
                                task,
                              });
                            }}
                            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[9px] border border-line text-ink-muted hover:text-rose-600 hover:border-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mandatory Explicit Confirmation Modal for Every Mutating / Destructive Google Tasks Action */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => {
            if (!executingAction) setPendingAction(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-tasks-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[20px] cockpit-panel text-ink shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono text-[10px] text-ink-muted inline-flex items-center gap-1.5">
                  {(pendingAction.type === 'delete_task' ||
                    pendingAction.type === 'clear_completed') && (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                  )}
                  <span>CONFIRM GOOGLE TASKS ACTION</span>
                </div>
                <h3 id="google-tasks-confirm-title" className="text-lg font-semibold text-ink">
                  {pendingAction.type === 'create_list' && 'Create new Google Task list?'}
                  {pendingAction.type === 'create_task' &&
                    (pendingAction.sourceBookingRef
                      ? `Send booking ${pendingAction.sourceBookingRef} to Google Tasks?`
                      : 'Create new Google Task?')}
                  {pendingAction.type === 'update_task' && 'Save changes to Google Task?'}
                  {pendingAction.type === 'toggle_status' &&
                    (pendingAction.nextStatus === 'completed'
                      ? 'Mark Google Task as completed?'
                      : 'Reopen completed Google Task?')}
                  {pendingAction.type === 'delete_task' && 'Delete task from Google Tasks?'}
                  {pendingAction.type === 'clear_completed' &&
                    'Clear all completed tasks from list?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={executingAction}
                aria-label="Close confirmation dialog"
                onClick={() => setPendingAction(null)}
                className="text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-[14px] surface-inset p-4 text-xs text-ink-secondary space-y-2 max-h-[260px] overflow-y-auto">
              {pendingAction.type === 'create_list' && (
                <p>
                  This will create a new task list named{' '}
                  <strong className="text-ink">{pendingAction.listTitle}</strong> in your
                  Google Tasks account.
                </p>
              )}

              {pendingAction.type === 'create_task' && (
                <>
                  <p className="text-ink-muted">
                    List: <strong className="text-ink">{pendingAction.taskListTitle}</strong>
                  </p>
                  <p>
                    Title: <strong className="text-ink">{pendingAction.draft.title}</strong>
                  </p>
                  {pendingAction.draft.dueDateKey && (
                    <p>
                      Due Date:{' '}
                      <strong className="text-ink tabular-nums">
                        {pendingAction.draft.dueDateKey}
                      </strong>
                    </p>
                  )}
                  {pendingAction.draft.notes && (
                    <div className="pt-1 border-t border-line">
                      <div className="font-mono text-[10px] text-ink-muted mb-1">NOTES PREVIEW</div>
                      <p className="whitespace-pre-line text-ink-secondary">
                        {pendingAction.draft.notes}
                      </p>
                    </div>
                  )}
                </>
              )}

              {pendingAction.type === 'update_task' && (
                <>
                  <p className="text-ink-muted">
                    List: <strong className="text-ink">{pendingAction.taskListTitle}</strong>
                  </p>
                  <p>
                    Updated Title:{' '}
                    <strong className="text-ink">{pendingAction.draft.title}</strong>
                  </p>
                  <p>
                    Due Date:{' '}
                    <strong className="text-ink tabular-nums">
                      {pendingAction.draft.dueDateKey || 'None'}
                    </strong>
                  </p>
                  {pendingAction.draft.notes && (
                    <div className="pt-1 border-t border-line">
                      <div className="font-mono text-[10px] text-ink-muted mb-1">UPDATED NOTES</div>
                      <p className="whitespace-pre-line text-ink-secondary">
                        {pendingAction.draft.notes}
                      </p>
                    </div>
                  )}
                </>
              )}

              {pendingAction.type === 'toggle_status' && (
                <p>
                  {pendingAction.nextStatus === 'completed' ? 'Mark ' : 'Reopen '}
                  <strong className="text-ink">{pendingAction.task.title}</strong> in{' '}
                  <strong className="text-ink">{pendingAction.taskListTitle}</strong> as{' '}
                  <strong>
                    {pendingAction.nextStatus === 'completed' ? 'Completed' : 'Open'}
                  </strong>
                  .
                </p>
              )}

              {pendingAction.type === 'delete_task' && (
                <p>
                  Permanently delete{' '}
                  <strong className="text-ink">{pendingAction.task.title}</strong> from{' '}
                  <strong className="text-ink">{pendingAction.taskListTitle}</strong>. This
                  cannot be undone from the admin console.
                </p>
              )}

              {pendingAction.type === 'clear_completed' && (
                <p>
                  Clear all{' '}
                  <strong className="text-ink">
                    {pendingAction.completedCount} completed task
                    {pendingAction.completedCount === 1 ? '' : 's'}
                  </strong>{' '}
                  from <strong className="text-ink">{pendingAction.taskListTitle}</strong>.
                  Hidden cleared tasks will no longer appear in the active list.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={executingAction}
                onClick={() => setPendingAction(null)}
                className="min-h-[42px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={executingAction}
                onClick={() => void handleExecuteConfirmedAction()}
                className={`min-h-[42px] px-5 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer transition-colors ${
                  pendingAction.type === 'delete_task' || pendingAction.type === 'clear_completed'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'os-cta-glow'
                }`}
              >
                {executingAction && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {pendingAction.type === 'delete_task'
                  ? 'Confirm Delete'
                  : pendingAction.type === 'clear_completed'
                    ? 'Confirm Clear Completed'
                    : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
