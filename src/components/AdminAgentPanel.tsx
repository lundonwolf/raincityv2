import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Wrench,
} from 'lucide-react';
import type { BookingRecord } from '../data/scooterData';
import {
  saveBlogPost,
  saveErrorCodeEntry,
  savePSettingProfile,
  sendBookingMessage,
  updateAdminBooking,
  updateAdminBookingStatus,
} from '../services/firestoreService';
import {
  callShopAgentApi,
  loadInitialServerPdfs,
  type ShopAgentConversationTurn,
  type ShopAgentProofStep,
  type ShopAgentToolResultPayload,
} from '../services/shopAgentClient';
import type { AppRoute } from '../types/routes';
import { BLOG_CATEGORY_META, type BlogPostRecord, type BlogPostStatus } from '../utils/blogUtils';
import { formatBookingDate } from '../utils/bookingDates';
import { BOOKING_STATUS_LABELS } from '../utils/bookingStatus';
import type { ErrorCodeRecord } from '../utils/errorCodeDb';
import type { PSettingRecord } from '../utils/pSettingsDb';
import type { ServerPdfOption } from '../utils/serverPdfCatalog';
import {
  buildAgentWorkspaceSnapshot,
  buildManualResearchPrompt,
  buildRepairJobWriteupPrompt,
  buildShopOperationsBrief,
  parseAndValidateAgentToolCalls,
  parseBatchManualQueue,
  type ShopAgentCitation,
  type ShopAgentParsedAction,
} from '../utils/shopAgentUtils';

export interface AdminAgentPanelProps {
  user: User;
  bookings: BookingRecord[];
  blogPosts: BlogPostRecord[];
  errorCodes: ErrorCodeRecord[];
  pSettings: PSettingRecord[];
  todayDateKey: string;
  businessName: string;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onNavigate: (route: AppRoute) => void;
  onJumpToBooking: (booking: BookingRecord) => void;
  onSendBookingToTasks: (booking: BookingRecord) => void;
  onOpenBlogTab: () => void;
}

type ActionExecutionStatus = 'pending_review' | 'applying' | 'applied' | 'skipped' | 'failed';

interface AgentActionState {
  action: ShopAgentParsedAction;
  status: ActionExecutionStatus;
  resultNote?: string;
  savedSlug?: string;
  savedBookingId?: string;
}

interface AgentFeedEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAtLabel: string;
  proofSteps?: ShopAgentProofStep[];
  thoughtSummaries?: string[];
  sources?: ShopAgentCitation[];
  actions?: AgentActionState[];
  errorText?: string;
}

type JobFocusTab = 'active' | 'attention' | 'completed';

function formatClockLabel(): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date());
}

function renderFormattedAgentText(text: string) {
  if (!text.trim()) return null;
  const paragraphs = text.split(/\n{2,}/);

  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-[#F4F4F0]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={idx}
            className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/8 text-[#E4E4E7]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-3 text-sm text-[#D4D4D8] leading-relaxed">
      {paragraphs.map((block, bIdx) => {
        const lines = block
          .split('\n')
          .map((l) => l.trimEnd())
          .filter((l) => l.trim().length > 0);
        if (lines.length === 0) return null;

        if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
          return (
            <h4 key={bIdx} className="text-sm font-semibold text-[#F4F4F0] pt-1">
              {lines[0].replace(/^#{1,3}\s+/, '')}
            </h4>
          );
        }

        const isBulletList = lines.every((l) => /^[-*•]\s+/.test(l.trim()) || /^\d+\.\s+/.test(l.trim()));
        if (isBulletList) {
          return (
            <ul key={bIdx} className="space-y-1.5 pl-4 list-disc marker:text-[#71717A]">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().replace(/^(?:[-*•]|\d+\.)\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-line">
            {lines.map((line, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 ? '\n' : ''}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function AdminAgentPanel({
  user,
  bookings,
  blogPosts,
  errorCodes,
  pSettings,
  todayDateKey,
  businessName,
  onFeedback,
  onError,
  onNavigate,
  onJumpToBooking,
  onSendBookingToTasks,
  onOpenBlogTab,
}: AdminAgentPanelProps) {
  const [autoApplyMode, setAutoApplyMode] = useState<boolean>(true);
  const [defaultPublishStatus, setDefaultPublishStatus] = useState<BlogPostStatus>('published');
  const [jobFocusTab, setJobFocusTab] = useState<JobFocusTab>('active');
  const [serverPdfs, setServerPdfs] = useState<ServerPdfOption[]>([]);

  const [manualQueueText, setManualQueueText] = useState('');
  const [batchStatus, setBatchStatus] = useState<{
    running: boolean;
    currentIndex: number;
    total: number;
    currentLabel: string;
  } | null>(null);

  const [promptInput, setPromptInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyStepLabel, setBusyStepLabel] = useState('');
  const [feed, setFeed] = useState<AgentFeedEntry[]>([]);
  const [expandedReasoningIds, setExpandedReasoningIds] = useState<string[]>([]);
  const [expandedPreviewCallIds, setExpandedPreviewCallIds] = useState<string[]>([]);

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    void loadInitialServerPdfs().then((pdfs) => {
      if (active) setServerPdfs(pdfs);
    });
    return () => {
      active = false;
    };
  }, []);

  const brief = useMemo(
    () =>
      buildShopOperationsBrief(bookings, blogPosts, {
        todayDateKey,
        serverPdfs,
      }),
    [bookings, blogPosts, todayDateKey, serverPdfs],
  );

  const workspaceSnapshot = useMemo(
    () =>
      buildAgentWorkspaceSnapshot({
        bookings,
        blogPosts,
        errorCodeCount: errorCodes.length,
        pSettingFamilies: pSettings.map((p) => `${p.brand} ${p.modelFamily}`),
        todayDateKey,
      }),
    [bookings, blogPosts, errorCodes.length, pSettings, todayDateKey],
  );

  const executeParsedAction = useCallback(
    async (
      parsed: ShopAgentParsedAction,
    ): Promise<{
      ok: boolean;
      note: string;
      savedSlug?: string;
      savedBookingId?: string;
    }> => {
      if (!parsed.valid) {
        return {
          ok: false,
          note: parsed.validationError || 'Validation failed for this action.',
        };
      }

      if (parsed.kind === 'blog_post') {
        const saved = await saveBlogPost(parsed.draft);
        return {
          ok: true,
          note: `${saved.status === 'published' ? 'Published' : 'Saved draft'} "${saved.title}" (/blog/${saved.slug})`,
          savedSlug: saved.slug,
        };
      }

      if (parsed.kind === 'booking_status') {
        await updateAdminBookingStatus(parsed.bookingId, parsed.nextStatus);
        return {
          ok: true,
          note: `Updated ${parsed.referenceId} status to ${BOOKING_STATUS_LABELS[parsed.nextStatus]}.`,
          savedBookingId: parsed.bookingId,
        };
      }

      if (parsed.kind === 'booking_details') {
        await updateAdminBooking(parsed.bookingId, parsed.mergedUpdates);
        return {
          ok: true,
          note: `Saved job updates on ${parsed.referenceId} (${parsed.changedFields.join(', ')}).`,
          savedBookingId: parsed.bookingId,
        };
      }

      if (parsed.kind === 'booking_message') {
        const target = bookings.find((b) => b.id === parsed.bookingId);
        if (!target) {
          return { ok: false, note: `Booking ${parsed.referenceId} is no longer loaded.` };
        }
        await sendBookingMessage({
          booking: target,
          senderUid: user.uid,
          senderRole: 'admin',
          senderName: user.displayName || businessName || 'Lead Mechanic',
          messageType: parsed.messageType,
          body: parsed.body,
        });
        return {
          ok: true,
          note: `Posted customer repair update on ${parsed.referenceId}.`,
          savedBookingId: parsed.bookingId,
        };
      }

      if (parsed.kind === 'error_code') {
        const saved = await saveErrorCodeEntry(parsed.draft);
        return {
          ok: true,
          note: `Saved error code ${saved.brand} ${saved.code} (${saved.title}).`,
        };
      }

      if (parsed.kind === 'p_settings') {
        const saved = await savePSettingProfile(parsed.draft);
        return {
          ok: true,
          note: `Saved P-Settings profile ${saved.brand} ${saved.modelFamily}.`,
        };
      }

      return { ok: false, note: 'Unsupported action type.' };
    },
    [bookings, businessName, user.displayName, user.uid],
  );

  const runAgentInstruction = useCallback(
    async (instructionText: string, options?: { silentFeedback?: boolean }): Promise<void> => {
      const cleanPrompt = instructionText.trim();
      if (!cleanPrompt) return;

      const historyTurns: ShopAgentConversationTurn[] = feed
        .filter((item) => item.text.trim().length > 0)
        .slice(-8)
        .map((item) => ({
          role: item.role,
          text: item.text,
        }));

      const userEntryId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setFeed((prev) => [
        ...prev,
        {
          id: userEntryId,
          role: 'user',
          text: cleanPrompt,
          createdAtLabel: formatClockLabel(),
        },
      ]);

      setBusy(true);
      setBusyStepLabel('Researching specs & evaluating workshop state...');
      onError('');

      try {
        const idToken = await user.getIdToken();
        const turn1 = await callShopAgentApi({
          idToken,
          prompt: cleanPrompt,
          history: historyTurns,
          workspace: workspaceSnapshot,
          defaultPublishStatus,
        });

        const latestPdfs = turn1.serverPdfs.length > 0 ? turn1.serverPdfs : serverPdfs;
        if (turn1.serverPdfs.length > 0) {
          setServerPdfs(turn1.serverPdfs);
        }

        const parsedActions = parseAndValidateAgentToolCalls(turn1.toolCalls, {
          bookings,
          blogPosts,
          serverPdfs: latestPdfs,
          defaultPublishStatus,
          todayDateKey,
          authorName: businessName,
        });

        let finalOutputText = turn1.outputText;
        const combinedProofSteps = [...turn1.proofSteps];
        const combinedThoughts = [...turn1.thoughtSummaries];
        const combinedSourcesMap = new Map<string, ShopAgentCitation>();
        for (const src of turn1.sources) {
          combinedSourcesMap.set(src.url, src);
        }

        const actionStates: AgentActionState[] = parsedActions.map((action) => ({
          action,
          status: action.valid ? 'pending_review' : 'failed',
          ...(!action.valid ? { resultNote: action.validationError } : {}),
        }));

        if (autoApplyMode && actionStates.some((a) => a.action.valid)) {
          setBusyStepLabel('Saving validated changes to Firestore...');
          const toolResults: ShopAgentToolResultPayload[] = [];
          let appliedCount = 0;

          for (let i = 0; i < actionStates.length; i += 1) {
            const item = actionStates[i];
            if (!item.action.valid) {
              toolResults.push({
                callId: item.action.callId,
                name: item.action.toolName,
                result: { ok: false, error: item.resultNote || 'Invalid tool arguments' },
              });
              continue;
            }
            try {
              const execRes = await executeParsedAction(item.action);
              actionStates[i] = {
                ...item,
                status: execRes.ok ? 'applied' : 'failed',
                resultNote: execRes.note,
                savedSlug: execRes.savedSlug,
                savedBookingId: execRes.savedBookingId,
              };
              if (execRes.ok) {
                appliedCount += 1;
              }
              toolResults.push({
                callId: item.action.callId,
                name: item.action.toolName,
                result: {
                  ok: execRes.ok,
                  message: execRes.note,
                  ...(execRes.savedSlug ? { slug: execRes.savedSlug } : {}),
                  ...(execRes.savedBookingId ? { bookingId: execRes.savedBookingId } : {}),
                },
              });
            } catch (execErr) {
              const msg = execErr instanceof Error ? execErr.message : 'Failed to write to Firestore.';
              actionStates[i] = {
                ...item,
                status: 'failed',
                resultNote: msg,
              };
              toolResults.push({
                callId: item.action.callId,
                name: item.action.toolName,
                result: { ok: false, error: msg },
              });
            }
          }

          if (appliedCount > 0 && !options?.silentFeedback) {
            const firstApplied = actionStates.find((a) => a.status === 'applied');
            if (firstApplied?.resultNote) {
              onFeedback(firstApplied.resultNote);
            }
          }

          // If Gemini emitted function_call steps without final wrap-up prose, run continuation turn
          if (!finalOutputText && toolResults.length > 0 && turn1.rawModelSteps.length > 0) {
            setBusyStepLabel('Summarizing saved workshop changes...');
            try {
              const turn2 = await callShopAgentApi({
                idToken,
                history: historyTurns,
                workspace: workspaceSnapshot,
                defaultPublishStatus,
                continuation: {
                  priorUserPrompt: cleanPrompt,
                  priorModelSteps: turn1.rawModelSteps,
                  toolResults,
                },
              });
              if (turn2.outputText) {
                finalOutputText = turn2.outputText;
              }
              combinedThoughts.push(...turn2.thoughtSummaries);
              for (const src of turn2.sources) {
                combinedSourcesMap.set(src.url, src);
              }
            } catch {
              // Non-fatal: Firestore mutations already succeeded; fallback summary is rendered below
            }
          }

          if (!finalOutputText) {
            const notes = actionStates
              .map((a) => a.resultNote)
              .filter((n): n is string => Boolean(n));
            finalOutputText =
              notes.length > 0
                ? notes.join('\n')
                : 'Completed the requested workshop updates.';
          }
        } else if (!finalOutputText && actionStates.length > 0) {
          finalOutputText =
            'Prepared the requested actions below. Review the details and click Apply Action when ready.';
        }

        const assistantEntryId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setFeed((prev) => [
          ...prev,
          {
            id: assistantEntryId,
            role: 'assistant',
            text: finalOutputText || 'No additional changes needed.',
            createdAtLabel: formatClockLabel(),
            proofSteps: combinedProofSteps,
            thoughtSummaries: combinedThoughts,
            sources: Array.from(combinedSourcesMap.values()),
            actions: actionStates,
          },
        ]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Shop Agent request failed.';
        const errEntryId = `err-${Date.now()}`;
        setFeed((prev) => [
          ...prev,
          {
            id: errEntryId,
            role: 'assistant',
            text: '',
            errorText: message,
            createdAtLabel: formatClockLabel(),
          },
        ]);
      } finally {
        setBusy(false);
        setBusyStepLabel('');
        window.setTimeout(() => {
          feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      }
    },
    [
      autoApplyMode,
      blogPosts,
      bookings,
      businessName,
      defaultPublishStatus,
      executeParsedAction,
      feed,
      onError,
      onFeedback,
      serverPdfs,
      todayDateKey,
      user,
      workspaceSnapshot,
    ],
  );

  const handleApplyPendingAction = async (entryId: string, callId: string) => {
    const entry = feed.find((e) => e.id === entryId);
    const targetState = entry?.actions?.find((a) => a.action.callId === callId);
    if (!targetState || targetState.status === 'applying' || targetState.status === 'applied') {
      return;
    }

    setFeed((prev) =>
      prev.map((item) =>
        item.id !== entryId
          ? item
          : {
              ...item,
              actions: item.actions?.map((act) =>
                act.action.callId === callId ? { ...act, status: 'applying' } : act,
              ),
            },
      ),
    );

    try {
      const res = await executeParsedAction(targetState.action);
      setFeed((prev) =>
        prev.map((item) =>
          item.id !== entryId
            ? item
            : {
                ...item,
                actions: item.actions?.map((act) =>
                  act.action.callId === callId
                    ? {
                        ...act,
                        status: res.ok ? 'applied' : 'failed',
                        resultNote: res.note,
                        savedSlug: res.savedSlug,
                        savedBookingId: res.savedBookingId,
                      }
                    : act,
                ),
              },
        ),
      );
      if (res.ok) {
        onFeedback(res.note);
      } else {
        onError(res.note);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to apply action.';
      setFeed((prev) =>
        prev.map((item) =>
          item.id !== entryId
            ? item
            : {
                ...item,
                actions: item.actions?.map((act) =>
                  act.action.callId === callId
                    ? { ...act, status: 'failed', resultNote: msg }
                    : act,
                ),
              },
        ),
      );
      onError(msg);
    }
  };

  const handleSkipPendingAction = (entryId: string, callId: string) => {
    setFeed((prev) =>
      prev.map((item) =>
        item.id !== entryId
          ? item
          : {
              ...item,
              actions: item.actions?.map((act) =>
                act.action.callId === callId
                  ? { ...act, status: 'skipped', resultNote: 'Skipped by admin.' }
                  : act,
              ),
            },
      ),
    );
  };

  const handlePromptSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !promptInput.trim()) return;
    const next = promptInput.trim();
    setPromptInput('');
    await runAgentInstruction(next);
  };

  const handleRunManualBatchQueue = async (modelsToProcess: string[]) => {
    if (busy || modelsToProcess.length === 0) return;
    setBatchStatus({
      running: true,
      currentIndex: 1,
      total: modelsToProcess.length,
      currentLabel: modelsToProcess[0],
    });

    for (let idx = 0; idx < modelsToProcess.length; idx += 1) {
      const modelName = modelsToProcess[idx];
      setBatchStatus({
        running: true,
        currentIndex: idx + 1,
        total: modelsToProcess.length,
        currentLabel: modelName,
      });

      const undocMatch = brief.undocumentedBookedModels.find(
        (m) => m.model.toLowerCase() === modelName.toLowerCase(),
      );

      const prompt = buildManualResearchPrompt(modelName, {
        publishStatus: defaultPublishStatus,
        matchingPdfUrl: undocMatch?.matchingPdf?.url,
        matchingPdfLabel: undocMatch?.matchingPdf?.label,
      });

      await runAgentInstruction(prompt, { silentFeedback: modelsToProcess.length > 1 });
    }

    setBatchStatus(null);
    setManualQueueText('');
    onFeedback(
      `Finished researching ${modelsToProcess.length} manual${modelsToProcess.length === 1 ? '' : 's'}.`,
    );
  };

  const displayedJobs = useMemo(() => {
    if (jobFocusTab === 'active') {
      const map = new Map<string, BookingRecord>();
      for (const b of brief.ongoingJobs) map.set(b.id, b);
      for (const b of brief.todayJobs) map.set(b.id, b);
      for (const b of brief.upcomingConfirmedJobs.slice(0, 6)) map.set(b.id, b);
      return Array.from(map.values()).slice(0, 10);
    }
    if (jobFocusTab === 'attention') {
      const map = new Map<string, BookingRecord>();
      for (const b of brief.overdueActiveJobs) map.set(b.id, b);
      for (const b of brief.pendingReviewJobs) map.set(b.id, b);
      return Array.from(map.values()).slice(0, 10);
    }
    return brief.recentCompletedJobs.slice(0, 8);
  }, [brief, jobFocusTab]);

  const parsedCustomQueue = useMemo(
    () => parseBatchManualQueue(manualQueueText, 8),
    [manualQueueText],
  );

  return (
    <div className="space-y-6" data-testid="admin-shop-agent-panel">
      {/* Top Operations Summary & Mode Controls */}
      <div className="rounded-[16px] bg-[#141418] border border-white/10 p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#F4F4F0] tracking-tight">
              Shop Agent · Manuals, Blog & Active Jobs
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Researches scooter manuals and specs for the blog, embeds server PDFs, and tracks active customer repair jobs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Execution Mode Toggle */}
            <div
              role="group"
              aria-label="Action saving mode"
              className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[#0B0B0E] border border-white/10"
            >
              <button
                type="button"
                onClick={() => setAutoApplyMode(true)}
                className={`min-h-[34px] px-3 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  autoApplyMode
                    ? 'bg-[#F4F4F0] text-[#121214]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Auto-save changes
              </button>
              <button
                type="button"
                onClick={() => setAutoApplyMode(false)}
                className={`min-h-[34px] px-3 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  !autoApplyMode
                    ? 'bg-[#F4F4F0] text-[#121214]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Review before saving
              </button>
            </div>

            {/* Default Blog Post Publish Mode */}
            <div
              role="group"
              aria-label="Default manual publish status"
              className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[#0B0B0E] border border-white/10"
            >
              <button
                type="button"
                onClick={() => setDefaultPublishStatus('published')}
                className={`min-h-[34px] px-3 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  defaultPublishStatus === 'published'
                    ? 'bg-[#E8452C] text-white'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Publish live
              </button>
              <button
                type="button"
                onClick={() => setDefaultPublishStatus('draft')}
                className={`min-h-[34px] px-3 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  defaultPublishStatus === 'draft'
                    ? 'bg-[#F4F4F0] text-[#121214]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Save as draft
              </button>
            </div>
          </div>
        </div>

        {/* High-Density Tabular Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-white/10">
          <div>
            <p className="text-xs text-[#A1A1AA]">Ongoing Repairs</p>
            <p className="text-2xl font-semibold text-[#F4F4F0] font-mono tabular-nums mt-0.5">
              {brief.ongoingJobs.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Today&apos;s Route ({todayDateKey})</p>
            <p className="text-2xl font-semibold text-[#F4F4F0] font-mono tabular-nums mt-0.5">
              {brief.todayJobs.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Needs Confirmation / Overdue</p>
            <p className="text-2xl font-semibold text-[#F4F4F0] font-mono tabular-nums mt-0.5">
              {brief.pendingReviewJobs.length + brief.overdueActiveJobs.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Manuals &amp; Guides in Blog</p>
            <p className="text-2xl font-semibold text-[#F4F4F0] font-mono tabular-nums mt-0.5">
              {brief.manualPostCount + brief.guidePostCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Booked Models Missing Manual</p>
            <p className="text-2xl font-semibold text-[#F4F4F0] font-mono tabular-nums mt-0.5">
              {brief.undocumentedBookedModels.length}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Operations + Live Agent Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Active Jobs Co-Pilot + Automatic Manual Queue */}
        <div className="xl:col-span-5 space-y-6">
          {/* Card 1: Active Jobs & Dispatch Tracker */}
          <div className="rounded-[16px] bg-[#141418] border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F4F4F0]">
                  Customer Bookings &amp; Active Jobs
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Prep van tools, log field notes, or write anonymized repair logs.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAgentInstruction(
                    `Give me a concise mechanic dispatch brief for today (${todayDateKey}): summarize my ongoing repairs, today's scheduled appointments, any overdue or unconfirmed bookings needing follow-up, and the specific tires, parts, and tools I should load in the van.`,
                  )
                }
                className="min-h-[36px] px-3 py-1.5 rounded-[10px] bg-white/8 hover:bg-white/14 text-xs font-medium text-[#F4F4F0] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                Brief My Jobs
              </button>
            </div>

            {/* Segmented Filter */}
            <div
              role="tablist"
              aria-label="Job queue filter"
              className="flex items-center gap-1 p-1 rounded-[10px] bg-[#0B0B0E] border border-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={jobFocusTab === 'active'}
                onClick={() => setJobFocusTab('active')}
                className={`flex-1 min-h-[34px] px-2.5 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  jobFocusTab === 'active'
                    ? 'bg-[#1F1F26] text-[#F4F4F0]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Ongoing &amp; Upcoming ({brief.ongoingJobs.length + brief.todayJobs.length + brief.upcomingConfirmedJobs.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={jobFocusTab === 'attention'}
                onClick={() => setJobFocusTab('attention')}
                className={`flex-1 min-h-[34px] px-2.5 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  jobFocusTab === 'attention'
                    ? 'bg-[#1F1F26] text-[#F4F4F0]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Needs Attention ({brief.pendingReviewJobs.length + brief.overdueActiveJobs.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={jobFocusTab === 'completed'}
                onClick={() => setJobFocusTab('completed')}
                className={`flex-1 min-h-[34px] px-2.5 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  jobFocusTab === 'completed'
                    ? 'bg-[#1F1F26] text-[#F4F4F0]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                }`}
              >
                Completed ({brief.recentCompletedJobs.length})
              </button>
            </div>

            {displayedJobs.length === 0 ? (
              <div className="py-6 text-center space-y-1.5 border-t border-white/8">
                <p className="text-xs font-medium text-[#D4D4D8]">
                  No bookings in this view right now.
                </p>
                <p className="text-xs text-[#71717A]">
                  Switch tabs above or ask the agent to summarize all recent customer jobs.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/8 border-t border-white/8 max-h-[420px] overflow-y-auto pr-1">
                {displayedJobs.map((job) => (
                  <div key={job.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F4F4F0] truncate">
                          {job.scooterModel || 'Electric Scooter'}{' '}
                          <span className="font-normal text-[#A1A1AA]">· {job.riderName}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A1A1AA] mt-0.5 font-mono tabular-nums">
                          <span>{job.referenceId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{BOOKING_STATUS_LABELS[job.status]}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {job.bookingDate ? formatBookingDate(job.bookingDate) : job.preferredDay}
                          </span>
                          {job.estimatedLaborLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{job.estimatedLaborLabel}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpToBooking(job)}
                        aria-label={`Open booking ${job.referenceId}`}
                        className="text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {job.notes && (
                      <p className="text-xs text-[#A1A1AA] line-clamp-2">
                        Issue: {job.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAgentInstruction(
                            `Prep me for job ${job.referenceId} (${job.scooterModel} for ${job.riderName}, services: ${job.serviceTitles.join(', ') || 'inspection'}, customer notes: "${job.notes || 'none'}"). Give me likely root causes, exact tire/battery/torque specs to verify, and tools/parts to bring.`,
                          )
                        }
                        className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/6 hover:bg-white/12 text-xs text-[#E4E4E7] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Prep &amp; Specs
                      </button>

                      {job.status !== 'completed' && job.status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setPromptInput(
                              `On job ${job.referenceId} (${job.scooterModel}), mark status as ongoing and append mechanic note: `,
                            );
                          }}
                          className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/6 hover:bg-white/12 text-xs text-[#E4E4E7] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Log Note / Status
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAgentInstruction(
                            buildRepairJobWriteupPrompt(job, defaultPublishStatus),
                          )
                        }
                        className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/6 hover:bg-white/12 text-xs text-[#E4E4E7] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Write Repair Blog
                      </button>

                      <button
                        type="button"
                        onClick={() => onSendBookingToTasks(job)}
                        aria-label={`Create task from booking ${job.referenceId}`}
                        className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/6 hover:bg-white/12 text-xs text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <ClipboardList className="w-3 h-3" aria-hidden="true" />
                        Task
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Automatic User Manuals & Guide Publisher */}
          <div className="rounded-[16px] bg-[#141418] border border-white/10 p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#F4F4F0]">
                Automatic Manual &amp; Guide Publisher
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Researches official user manuals, tire PSI, torque charts, and error codes, attaches matching server PDFs ({serverPdfs.length} on disk), and saves to the Blog.
              </p>
            </div>

            {/* Auto-detected Booked Models Missing Manuals */}
            {brief.undocumentedBookedModels.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#D4D4D8]">
                    Booked Scooters Missing a Blog Manual
                  </p>
                  {brief.undocumentedBookedModels.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleRunManualBatchQueue(
                          brief.undocumentedBookedModels.slice(0, 4).map((m) => m.model),
                        )
                      }
                      className="text-xs font-semibold text-[#E8452C] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Auto-Add Top {Math.min(4, brief.undocumentedBookedModels.length)}
                    </button>
                  )}
                </div>

                <div className="divide-y divide-white/8">
                  {brief.undocumentedBookedModels.slice(0, 6).map((item) => (
                    <div
                      key={item.normalizedKey}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F4F4F0] truncate">
                          {item.model}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA] font-mono tabular-nums truncate">
                          {item.bookingCount} booking{item.bookingCount === 1 ? '' : 's'}
                          {item.matchingPdf ? ` · Server PDF matched (${item.matchingPdf.name})` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRunManualBatchQueue([item.model])}
                        className="min-h-[32px] px-3 py-1 rounded-[8px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Add Manual
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Batch Queue Input */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <label
                htmlFor="agent-manual-queue-input"
                className="block text-xs font-semibold text-[#D4D4D8]"
              >
                Scooter Models or Workshop Topics (One per line or comma-separated)
              </label>
              <textarea
                id="agent-manual-queue-input"
                rows={3}
                value={manualQueueText}
                onChange={(e) => setManualQueueText(e.target.value)}
                placeholder={'Segway Ninebot Max G2\nKaabo Mantis King GT\nNami Klima Tire PSI & Torque Manual'}
                className="w-full rounded-[10px] bg-[#0B0B0E] border border-white/12 px-3 py-2 text-xs text-[#F4F4F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E8452C]"
              />

              {batchStatus && (
                <div className="flex items-center gap-2 text-xs text-[#E4E4E7] font-mono tabular-nums">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E8452C] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Processing {batchStatus.currentIndex}/{batchStatus.total}: {batchStatus.currentLabel}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                  {parsedCustomQueue.length > 0
                    ? `${parsedCustomQueue.length} item${parsedCustomQueue.length === 1 ? '' : 's'} queued`
                    : 'Up to 8 manuals per batch'}
                </span>
                <button
                  type="button"
                  disabled={busy || parsedCustomQueue.length === 0}
                  onClick={() => void handleRunManualBatchQueue(parsedCustomQueue)}
                  className="min-h-[36px] px-4 py-1.5 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Research &amp; Add to Blog
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Live Multi-Turn Agent Console & Proof-of-Work Feed */}
        <div className="xl:col-span-7 rounded-[16px] bg-[#141418] border border-white/10 flex flex-col min-h-[640px]">
          {/* Console Header */}
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#F4F4F0]">
                Workshop Command Console
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Ask to add manuals, research error codes or P-settings, summarize routes, or update customer bookings.
              </p>
            </div>
            {feed.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setFeed([])}
                className="min-h-[34px] px-3 py-1 rounded-[8px] border border-white/12 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Clear Session
              </button>
            )}
          </div>

          {/* Conversation & Proof-of-Work Timeline */}
          <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[620px]">
            {feed.length === 0 ? (
              <div className="py-8 space-y-5">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-[#F4F4F0]">
                    Ready for workshop instructions
                  </p>
                  <p className="text-xs text-[#A1A1AA] max-w-xl leading-relaxed">
                    Choose a quick workflow below, trigger a job or manual from the left panel, or type any request below.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      title: 'Brief active jobs & van parts',
                      prompt: `Summarize my ongoing repairs, today's scheduled appointments (${todayDateKey}), and any unconfirmed or overdue bookings, plus a checklist of parts and tools to load.`,
                    },
                    {
                      title: 'Publish Segway Ninebot Max G2 manual',
                      prompt: buildManualResearchPrompt('Segway Ninebot Max G2', {
                        publishStatus: defaultPublishStatus,
                      }),
                    },
                    {
                      title: 'Publish Apollo City Pro service manual',
                      prompt: buildManualResearchPrompt('Apollo City Pro', {
                        publishStatus: defaultPublishStatus,
                      }),
                    },
                    {
                      title: 'Add Seattle wet-weather rider guide',
                      prompt: `Research electric scooter IP water-resistance ratings, deck seal care, and wet-braking maintenance, and publish a practical "Seattle Wet-Weather Electric Scooter Survival & Maintenance Guide" (category: "guide", status: "${defaultPublishStatus}") to our blog.`,
                    },
                  ].map((starter) => (
                    <button
                      key={starter.title}
                      type="button"
                      disabled={busy}
                      onClick={() => void runAgentInstruction(starter.prompt)}
                      className="text-left p-3.5 rounded-[12px] bg-[#0B0B0E] hover:bg-white/6 border border-white/10 transition-colors space-y-1 cursor-pointer disabled:opacity-50"
                    >
                      <p className="text-xs font-semibold text-[#F4F4F0]">{starter.title}</p>
                      <p className="text-xs text-[#A1A1AA] line-clamp-2">{starter.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              feed.map((entry) => {
                if (entry.role === 'user') {
                  return (
                    <div key={entry.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-[12px] bg-[#1F1F26] border border-white/10 px-4 py-3 space-y-1">
                        <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                          Admin · {entry.createdAtLabel}
                        </p>
                        <p className="text-sm text-[#F4F4F0] whitespace-pre-wrap">{entry.text}</p>
                      </div>
                    </div>
                  );
                }

                const reasoningExpanded = expandedReasoningIds.includes(entry.id);

                return (
                  <div
                    key={entry.id}
                    className="rounded-[12px] bg-[#0B0B0E] border border-white/10 p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA] font-mono tabular-nums">
                      <span>Shop Agent · {entry.createdAtLabel}</span>
                      {entry.thoughtSummaries && entry.thoughtSummaries.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={reasoningExpanded}
                          onClick={() =>
                            setExpandedReasoningIds((prev) =>
                              prev.includes(entry.id)
                                ? prev.filter((id) => id !== entry.id)
                                : [...prev, entry.id],
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F4F4F0] cursor-pointer"
                        >
                          {reasoningExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          Reasoning notes ({entry.thoughtSummaries.length})
                        </button>
                      )}
                    </div>

                    {/* Dynamic Proof-of-Work Steps */}
                    {entry.proofSteps && entry.proofSteps.length > 0 && (
                      <div className="space-y-1.5 pb-3 border-b border-white/8">
                        {entry.proofSteps.map((step, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex items-start gap-2 text-xs text-[#A1A1AA]"
                          >
                            {step.kind === 'search' || step.kind === 'url_fetch' ? (
                              <Globe className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
                            )}
                            <span className="leading-snug">{step.label}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Expandable Reasoning Disclosure */}
                    {reasoningExpanded && entry.thoughtSummaries && entry.thoughtSummaries.length > 0 && (
                      <div className="rounded-[10px] bg-[#141418] border border-white/8 p-3 space-y-2 text-xs text-[#A1A1AA]">
                        {entry.thoughtSummaries.map((t, idx) => (
                          <p key={idx} className="whitespace-pre-line leading-relaxed">
                            {t}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Error Alert if API failed */}
                    {entry.errorText && (
                      <div
                        role="alert"
                        className="rounded-[10px] bg-[#E8452C]/12 border border-[#E8452C]/35 p-3 text-xs text-[#FCA5A5]"
                      >
                        {entry.errorText}
                      </div>
                    )}

                    {/* Agent Output Prose */}
                    {entry.text && renderFormattedAgentText(entry.text)}

                    {/* Executed or Pending Firestore Actions */}
                    {entry.actions && entry.actions.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t border-white/8">
                        <p className="text-xs font-semibold text-[#D4D4D8]">
                          Workshop Database Actions ({entry.actions.length})
                        </p>

                        {entry.actions.map((actState) => {
                          const { action } = actState;
                          const previewOpen = expandedPreviewCallIds.includes(action.callId);
                          const matchedBooking =
                            action.kind === 'booking_status' ||
                            action.kind === 'booking_details' ||
                            action.kind === 'booking_message'
                              ? bookings.find((b) => b.id === action.bookingId)
                              : undefined;

                          return (
                            <div
                              key={action.callId}
                              className="rounded-[10px] bg-[#141418] border border-white/10 p-3.5 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="space-y-0.5 min-w-0">
                                  <p className="text-xs font-semibold text-[#F4F4F0]">
                                    {action.label}
                                  </p>
                                  <p className="text-xs text-[#A1A1AA]">{action.summary}</p>
                                  {action.kind === 'blog_post' && (
                                    <p className="text-[11px] text-[#A1A1AA] font-mono tabular-nums">
                                      {BLOG_CATEGORY_META[action.draft.category].label} · /blog/{action.draft.slug}
                                      {action.draft.manualUrl ? ` · PDF/Manual attached` : ''}
                                    </p>
                                  )}
                                </div>

                                <span className="text-xs font-mono tabular-nums text-[#A1A1AA] shrink-0">
                                  {actState.status === 'applied' && 'Saved'}
                                  {actState.status === 'applying' && 'Saving...'}
                                  {actState.status === 'pending_review' && 'Awaiting Review'}
                                  {actState.status === 'skipped' && 'Skipped'}
                                  {actState.status === 'failed' && 'Needs Fix'}
                                </span>
                              </div>

                              {actState.resultNote && (
                                <p
                                  className={`text-xs ${
                                    actState.status === 'failed'
                                      ? 'text-[#FCA5A5]'
                                      : 'text-emerald-300'
                                  }`}
                                >
                                  {actState.status === 'applied' && (
                                    <Check className="w-3.5 h-3.5 inline mr-1 -mt-0.5" aria-hidden="true" />
                                  )}
                                  {actState.resultNote}
                                </p>
                              )}

                              {/* Optional Markdown Preview Toggle for Blog Drafts */}
                              {action.kind === 'blog_post' && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedPreviewCallIds((prev) =>
                                        prev.includes(action.callId)
                                          ? prev.filter((id) => id !== action.callId)
                                          : [...prev, action.callId],
                                      )
                                    }
                                    className="text-xs text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                                    {previewOpen ? 'Hide article markdown' : 'Inspect article markdown'}
                                  </button>
                                  {previewOpen && (
                                    <pre className="mt-2 max-h-56 overflow-y-auto rounded-[8px] bg-[#0B0B0E] border border-white/8 p-3 text-[11px] font-mono text-[#D4D4D8] whitespace-pre-wrap">
                                      {action.draft.content}
                                    </pre>
                                  )}
                                </div>
                              )}

                              {/* Action Controls / Deep Links */}
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {actState.status === 'pending_review' && action.valid && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleApplyPendingAction(entry.id, action.callId)}
                                      className="min-h-[32px] px-3 py-1 rounded-[8px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      Apply Action
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSkipPendingAction(entry.id, action.callId)}
                                      className="min-h-[32px] px-3 py-1 rounded-[8px] border border-white/12 text-xs text-[#A1A1AA] hover:text-[#F4F4F0] whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      Skip
                                    </button>
                                  </>
                                )}

                                {actState.status === 'applied' && actState.savedSlug && (
                                  <>
                                    {action.kind === 'blog_post' && action.draft.status === 'published' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onNavigate(`/blog/${actState.savedSlug!}`)
                                        }
                                        className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/8 hover:bg-white/14 text-xs font-medium text-[#F4F4F0] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                        View Live Blog Post
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={onOpenBlogTab}
                                      className="min-h-[30px] px-2.5 py-1 rounded-[8px] border border-white/12 text-xs text-[#A1A1AA] hover:text-[#F4F4F0] whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      Open in Blog Manager
                                    </button>
                                  </>
                                )}

                                {matchedBooking && (
                                  <button
                                    type="button"
                                    onClick={() => onJumpToBooking(matchedBooking)}
                                    className="min-h-[30px] px-2.5 py-1 rounded-[8px] bg-white/8 hover:bg-white/14 text-xs font-medium text-[#F4F4F0] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Jump to Booking {matchedBooking.referenceId}
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Grounded Web Citations */}
                    {entry.sources && entry.sources.length > 0 && (
                      <div className="pt-2 border-t border-white/8 space-y-1.5">
                        <p className="text-xs font-medium text-[#A1A1AA]">
                          Verified Web Sources
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                          {entry.sources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[#D4D4D8] hover:text-white underline underline-offset-2 inline-flex items-center gap-1 max-w-[280px] truncate"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {busy && (
              <div className="rounded-[12px] bg-[#0B0B0E] border border-white/10 p-4 flex items-center gap-3 text-xs text-[#D4D4D8]">
                <Loader2 className="w-4 h-4 animate-spin text-[#E8452C] shrink-0" aria-hidden="true" />
                <span>{busyStepLabel || 'Working...'}</span>
              </div>
            )}

            <div ref={feedEndRef} />
          </div>

          {/* Command Input Bar */}
          <form
            onSubmit={(e) => void handlePromptSubmit(e)}
            className="p-4 border-t border-white/10 bg-[#101014] rounded-b-[16px]"
          >
            <label htmlFor="shop-agent-command-input" className="sr-only">
              Ask the Shop Agent
            </label>
            <div className="flex items-end gap-2.5">
              <textarea
                id="shop-agent-command-input"
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!busy && promptInput.trim()) {
                      void handlePromptSubmit(e as unknown as FormEvent);
                    }
                  }
                }}
                placeholder="Example: Add a user manual & tire PSI guide for Kaabo Mantis King GT, or mark RCS-1042 ongoing and log new brake pads..."
                className="flex-1 rounded-[10px] bg-[#0B0B0E] border border-white/12 px-3.5 py-2.5 text-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E8452C] resize-none"
              />
              <button
                type="submit"
                disabled={busy || !promptInput.trim()}
                className="min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
