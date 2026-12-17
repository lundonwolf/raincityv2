import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { cleanCandidateApiKey, loadAndResolveGeminiEnv } from './geminiEnv.ts';
import type { ServerPdfItem } from './serverAssets.ts';
import { formatPdfFilenameAsTitle } from '../src/utils/serverPdfCatalog.ts';
import type {
  AgentWorkspaceSnapshot,
  ShopAgentCitation,
  ShopAgentRawToolCall,
} from '../src/utils/shopAgentUtils.ts';

export const SHOP_AGENT_MODEL = 'gemini-4-hydrogen';
export const SHOP_AGENT_FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const __agentDir = path.dirname(fileURLToPath(import.meta.url));
const __projectRoot = path.resolve(__agentDir, '..');

export interface ShopAgentConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ShopAgentToolResultInput {
  callId: string;
  name: string;
  result: Record<string, unknown>;
}

export interface ShopAgentContinuationInput {
  priorUserPrompt: string;
  priorModelSteps: unknown[];
  toolResults: ShopAgentToolResultInput[];
}

export interface ShopAgentRequestPayload {
  prompt: string;
  history: ShopAgentConversationTurn[];
  workspace: AgentWorkspaceSnapshot | null;
  defaultPublishStatus: 'published' | 'draft';
  continuation: ShopAgentContinuationInput | null;
}

export interface ShopAgentProofStep {
  kind: 'search' | 'url_fetch' | 'thought' | 'tool_call';
  label: string;
  detail?: string;
}

export interface ShopAgentResponsePayload {
  ok: true;
  model: string;
  outputText: string;
  thoughtSummaries: string[];
  searchQueries: string[];
  sources: ShopAgentCitation[];
  toolCalls: ShopAgentRawToolCall[];
  proofSteps: ShopAgentProofStep[];
  rawModelSteps: unknown[];
}

const ALLOWED_AGENT_TOOL_NAMES = new Set([
  'publish_or_draft_blog_post',
  'update_booking_status',
  'update_booking_job_details',
  'send_customer_job_update',
  'upsert_error_code',
  'upsert_p_settings_profile',
]);

const ALLOWED_REPLAY_STEP_TYPES = new Set([
  'model_output',
  'thought',
  'function_call',
  'google_search_call',
  'google_search_result',
  'url_context_call',
  'url_context_result',
]);

function getGeminiClient(): GoogleGenAI {
  let apiKey = cleanCandidateApiKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    apiKey = loadAndResolveGeminiEnv({ rootDirs: [__projectRoot, process.cwd()] });
  }
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  );
}

export function shouldRetryWithoutGoogleSearch(err: unknown): boolean {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : 0;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();

  // Never mask an invalid API key or HTTP referrer restriction as a search fallback
  if (
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('referer') ||
    msg.includes('referrer')
  ) {
    return false;
  }

  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('too_many_requests') ||
    msg.includes('google_search') ||
    msg.includes('search grounding')
  );
}

export function sanitizeHttpCitationUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function parseShopAgentRequestBody(body: unknown): ShopAgentRequestPayload {
  const rec = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const prompt = typeof rec.prompt === 'string' ? rec.prompt.trim().slice(0, 4000) : '';
  const defaultPublishStatus: 'published' | 'draft' =
    rec.defaultPublishStatus === 'draft' ? 'draft' : 'published';

  const rawHistory = Array.isArray(rec.history) ? rec.history : [];
  const history: ShopAgentConversationTurn[] = [];
  for (const item of rawHistory.slice(-10)) {
    if (!item || typeof item !== 'object') continue;
    const turn = item as Record<string, unknown>;
    const role = turn.role === 'assistant' ? 'assistant' : turn.role === 'user' ? 'user' : null;
    const text = typeof turn.text === 'string' ? turn.text.trim().slice(0, 3500) : '';
    if (role && text) {
      history.push({ role, text });
    }
  }

  let workspace: AgentWorkspaceSnapshot | null = null;
  if (rec.workspace && typeof rec.workspace === 'object') {
    const w = rec.workspace as Record<string, unknown>;
    workspace = {
      todayDateKey: typeof w.todayDateKey === 'string' ? w.todayDateKey.slice(0, 12) : '',
      activeBookings: Array.isArray(w.activeBookings)
        ? (w.activeBookings.slice(0, 30) as AgentWorkspaceSnapshot['activeBookings'])
        : [],
      recentCompletedBookings: Array.isArray(w.recentCompletedBookings)
        ? (w.recentCompletedBookings.slice(0, 10) as AgentWorkspaceSnapshot['recentCompletedBookings'])
        : [],
      existingBlogPosts: Array.isArray(w.existingBlogPosts)
        ? (w.existingBlogPosts.slice(0, 80) as AgentWorkspaceSnapshot['existingBlogPosts'])
        : [],
      undocumentedBookedModels: Array.isArray(w.undocumentedBookedModels)
        ? w.undocumentedBookedModels.map((m) => String(m ?? '').slice(0, 100)).slice(0, 20)
        : [],
      existingErrorCodeCount:
        typeof w.existingErrorCodeCount === 'number' && Number.isFinite(w.existingErrorCodeCount)
          ? Math.max(0, Math.round(w.existingErrorCodeCount))
          : 0,
      existingPSettingFamilies: Array.isArray(w.existingPSettingFamilies)
        ? w.existingPSettingFamilies.map((f) => String(f ?? '').slice(0, 100)).slice(0, 30)
        : [],
    };
  }

  let continuation: ShopAgentContinuationInput | null = null;
  if (rec.continuation && typeof rec.continuation === 'object') {
    const c = rec.continuation as Record<string, unknown>;
    const priorUserPrompt =
      typeof c.priorUserPrompt === 'string' ? c.priorUserPrompt.trim().slice(0, 4000) : '';
    const priorModelSteps = Array.isArray(c.priorModelSteps)
      ? c.priorModelSteps
          .filter(
            (s): s is Record<string, unknown> =>
              Boolean(
                s &&
                  typeof s === 'object' &&
                  typeof (s as Record<string, unknown>).type === 'string' &&
                  ALLOWED_REPLAY_STEP_TYPES.has(String((s as Record<string, unknown>).type)),
              ),
          )
          .slice(0, 24)
      : [];
    const rawResults = Array.isArray(c.toolResults) ? c.toolResults : [];
    const toolResults: ShopAgentToolResultInput[] = [];
    for (const r of rawResults.slice(0, 12)) {
      if (!r || typeof r !== 'object') continue;
      const item = r as Record<string, unknown>;
      const callId = typeof item.callId === 'string' ? item.callId.trim().slice(0, 120) : '';
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const result =
        item.result && typeof item.result === 'object'
          ? (item.result as Record<string, unknown>)
          : { status: 'ok' };
      if (callId && ALLOWED_AGENT_TOOL_NAMES.has(name)) {
        toolResults.push({ callId, name, result });
      }
    }
    if (priorUserPrompt && priorModelSteps.length > 0 && toolResults.length > 0) {
      continuation = { priorUserPrompt, priorModelSteps, toolResults };
    }
  }

  return {
    prompt,
    history,
    workspace,
    defaultPublishStatus,
    continuation,
  };
}

export function buildShopAgentSystemInstruction(params: {
  businessName: string;
  workspace: AgentWorkspaceSnapshot | null;
  serverPdfs: readonly ServerPdfItem[];
  defaultPublishStatus: 'published' | 'draft';
}): string {
  const pdfSummary =
    params.serverPdfs.length > 0
      ? params.serverPdfs
          .slice(0, 40)
          .map((p) => `- "${formatPdfFilenameAsTitle(p.name)}" (${p.name}) -> path: ${p.url}`)
          .join('\n')
      : 'None uploaded on disk yet (you can still link official https:// manual URLs or PDF links found via Google Search).';

  const workspaceJson = params.workspace
    ? JSON.stringify(params.workspace, null, 2)
    : '{"note":"No live snapshot attached"}';

  return [
    `You are the Workshop Operations & Technical Reference Agent for ${params.businessName} (Seattle mobile & bench electric scooter repair).`,
    'You work directly for the shop owner/lead mechanic inside the authenticated Admin Console.',
    '',
    'YOUR TWO CORE RESPONSIBILITIES:',
    '1. AUTOMATIC USER MANUALS & WORKSHOP BLOG / KNOWLEDGE PUBLISHING:',
    '   - Use Google Search (and URL Context when given a URL) to research accurate manufacturer user manuals, official PDF links, battery voltage/capacity, motor wattage, tire dimensions, recommended front/rear PSI, fastener torque values, common dashboard error codes, P-settings, and wet-weather maintenance steps.',
    `   - Call publish_or_draft_blog_post to save thorough, practical, rider-friendly reference articles straight into the Blog section (default status preference: "${params.defaultPublishStatus}").`,
    '   - Format blog post markdown cleanly using our native blog renderer blocks:',
    '     * `## Section Heading` and `### Subheading`',
    '     * `:::specs` ... `:::` with `Key: Value` lines for quick scannable specifications (Battery, Motor, Tire Size, Tire PSI, Brakes, Weight, IP Rating)',
    '     * Standard Markdown pipe tables (`| Part / Check | Spec | Notes |`) for torque specs, maintenance intervals, or error code tables',
    '     * `:::tip Title` ... `:::` or `:::warning Title` ... `:::` for mechanic insights and safety warnings',
    '     * `:::details Summary Title` ... `:::` for deep step-by-step teardown or troubleshooting procedures',
    '     * `:::pdf <url> | <Document Title> :::` whenever an uploaded server PDF path (from SERVER PDF FILES below) or a verified direct https://...pdf link is available.',
    '   - Check `existingBlogPosts` in the workspace snapshot before creating a post so you update an existing slug rather than creating duplicates.',
    '   - When turning a customer repair job into a `"repair-job"` blog post, NEVER include customer names, emails, phone numbers, or street addresses — keep all repair write-ups 100% anonymized.',
    '   - You may also call `upsert_error_code` or `upsert_p_settings_profile` when the admin asks to add fault codes or P-settings to the shop databases.',
    '',
    '2. CUSTOMER BOOKINGS & ACTIVE FIELD JOBS TRACKER:',
    '   - Help the mechanic stay on top of active jobs (`ongoing`), today\'s scheduled stops, unconfirmed requests (`pending`), reschedules (`needs_reschedule`), and upcoming confirmed bookings (`confirmed`, `contacted`).',
    '   - Valid booking statuses are strictly: `pending`, `contacted`, `confirmed`, `ongoing`, `needs_reschedule`, `completed`, `cancelled`.',
    '   - When asked to log progress, diagnosis, parts used, price estimate updates, or schedule changes on a job, call `update_booking_job_details` (prefer `appendMechanicNote` so existing mechanic notes are preserved with a date stamp).',
    '   - When asked to change only a job\'s status, call `update_booking_status`.',
    '   - When asked to message/notify a customer on their booking thread, call `send_customer_job_update`.',
    '   - When briefing the mechanic on today\'s or active jobs, list each job concisely with Reference ID, Rider Name, Scooter Model, Time Window, Services, and recommended tools/parts to pack in the van.',
    '',
    'AVAILABLE SERVER PDF FILES ON DISK:',
    pdfSummary,
    '',
    'LIVE WORKSHOP SNAPSHOT (Bookings, Existing Blog Catalog & Undocumented Booked Models):',
    workspaceJson,
  ].join('\n');
}

export const SHOP_AGENT_CORE_TOOLS = [
  { type: 'url_context' as const },
  {
    type: 'function' as const,
    name: 'publish_or_draft_blog_post',
    description:
      'Create or update a scooter user manual, technical specification sheet, error-code guide, rider maintenance guide, or anonymized repair-job write-up in the website Blog section.',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Clear, descriptive title (e.g. "Segway Ninebot Max G2 User Manual, Tire PSI & Service Specs").',
        },
        slug: {
          type: 'string',
          description: 'Optional URL slug in lowercase-kebab-case. Match an existing slug to update it.',
        },
        category: {
          type: 'string',
          description: 'One of: "manual", "guide", "error-codes", or "repair-job".',
        },
        summary: {
          type: 'string',
          description: '1–2 sentence overview (20–340 characters) shown on blog cards and search snippets.',
        },
        content: {
          type: 'string',
          description:
            'Full structured Markdown body using ## headings, :::specs blocks, pipe tables, :::tip / :::warning callouts, :::details collapsible steps, and :::pdf <url> | <title> ::: when a PDF URL or server PDF path exists.',
        },
        scooterModels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Exact scooter model names covered by this post (e.g. ["Segway Ninebot Max G2"]).',
        },
        errorCodes: {
          type: 'array',
          items: { type: 'string' },
          description: 'Related dashboard error codes if applicable (e.g. ["E14", "E15"]).',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Short lowercase search tags (e.g. ["user-manual", "tire-psi", "torque-specs"]).',
        },
        coverPreset: {
          type: 'string',
          description:
            'Built-in workshop cover preset: "preset:overhaul", "preset:electrical", "preset:battery", "preset:tire", "preset:brake", "preset:mobility", "preset:van", or "preset:studio".',
        },
        manualUrl: {
          type: 'string',
          description:
            'Server PDF path (e.g. "/pdfs/model.pdf", "/assets/model.pdf") or verified official https:// manual/PDF URL.',
        },
        manualLabel: {
          type: 'string',
          description: 'Human-readable button/embed label for manualUrl (e.g. "Segway Ninebot Max G2 Official Manual (PDF)").',
        },
        status: {
          type: 'string',
          description: '"published" or "draft".',
        },
        featured: {
          type: 'boolean',
          description: 'Set true only when highlighting a flagship manual or guide.',
        },
      },
      required: ['title', 'category', 'summary', 'content', 'scooterModels'],
    },
  },
  {
    type: 'function' as const,
    name: 'update_booking_status',
    description:
      'Update the workflow status of a customer booking or active repair job.',
    parameters: {
      type: 'object',
      properties: {
        referenceId: {
          type: 'string',
          description: 'Booking ID or Reference ID (e.g. "RCS-1042").',
        },
        status: {
          type: 'string',
          description:
            'Target status: "pending", "contacted", "confirmed", "ongoing", "needs_reschedule", "completed", or "cancelled".',
        },
      },
      required: ['referenceId', 'status'],
    },
  },
  {
    type: 'function' as const,
    name: 'update_booking_job_details',
    description:
      'Log mechanic progress/diagnostic notes, update labor estimate or duration, change status, or reschedule date/time window on a customer booking.',
    parameters: {
      type: 'object',
      properties: {
        referenceId: {
          type: 'string',
          description: 'Booking ID or Reference ID (e.g. "RCS-1042").',
        },
        appendMechanicNote: {
          type: 'string',
          description:
            'New timestamped mechanic note to append to adminNotes (e.g. parts installed, voltage readings, torque check).',
        },
        status: {
          type: 'string',
          description:
            'Optional updated status: "pending", "contacted", "confirmed", "ongoing", "needs_reschedule", "completed", or "cancelled".',
        },
        estimatedLaborLabel: {
          type: 'string',
          description: 'Optional updated labor/price estimate label (e.g. "$115").',
        },
        estimatedMinutes: {
          type: 'number',
          description: 'Optional updated estimated job duration in minutes (15–600).',
        },
        bookingDate: {
          type: 'string',
          description: 'Optional updated appointment date in YYYY-MM-DD format.',
        },
        preferredWindow: {
          type: 'string',
          description: 'Optional updated arrival window (e.g. "10:00 AM – 12:00 PM").',
        },
      },
      required: ['referenceId'],
    },
  },
  {
    type: 'function' as const,
    name: 'send_customer_job_update',
    description:
      'Post a repair status update or message to the customer on their booking thread (visible in the rider My Account portal).',
    parameters: {
      type: 'object',
      properties: {
        referenceId: {
          type: 'string',
          description: 'Booking ID or Reference ID.',
        },
        message: {
          type: 'string',
          description: 'Clear, friendly mechanic update message for the customer.',
        },
        messageType: {
          type: 'string',
          description: '"status_update" or "chat".',
        },
      },
      required: ['referenceId', 'message'],
    },
  },
  {
    type: 'function' as const,
    name: 'upsert_error_code',
    description:
      'Add or update a scooter dashboard error code diagnostic entry in the Error Codes database.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Fault code string (e.g. "E14", "Error 21").' },
        brand: { type: 'string', description: 'Brand name (e.g. "Segway / Ninebot", "Kaabo", "Apollo").' },
        title: { type: 'string', description: 'Fault title (e.g. "Throttle Hall Sensor Fault").' },
        subsystem: {
          type: 'string',
          description:
            'One of: "throttle", "brake", "motor-hall", "controller", "battery-bms", "dashboard-comm", "thermal", "charging", "other".',
        },
        severity: {
          type: 'string',
          description: 'One of: "critical", "high", "medium", "low".',
        },
        models: {
          type: 'array',
          items: { type: 'string' },
          description: 'Affected scooter models.',
        },
        summary: { type: 'string', description: 'Short plain-English explanation of the fault.' },
        symptoms: { type: 'string', description: 'Visible symptoms or dash behavior.' },
        causes: { type: 'string', description: 'Primary electrical or mechanical causes.' },
        fixGuide: { type: 'string', description: 'Step-by-step troubleshooting and repair procedure.' },
        estimatedRepair: { type: 'string', description: 'Typical workshop repair range (e.g. "$65–$110").' },
        status: { type: 'string', description: '"published" or "draft".' },
      },
      required: ['code', 'brand', 'title', 'subsystem', 'severity', 'summary', 'fixGuide'],
    },
  },
  {
    type: 'function' as const,
    name: 'upsert_p_settings_profile',
    description:
      'Add or update a scooter LCD P-Settings parameter menu profile in the P-Settings database.',
    parameters: {
      type: 'object',
      properties: {
        brand: { type: 'string', description: 'Scooter brand (e.g. "Kaabo", "Vsett", "Segway").' },
        modelFamily: { type: 'string', description: 'Display/model family label (e.g. "QS-S4 / LT01 Trigger Display").' },
        displayType: { type: 'string', description: 'Display hardware name.' },
        models: { type: 'array', items: { type: 'string' }, description: 'Applicable scooter models.' },
        summary: { type: 'string', description: 'Overview of this P-settings profile.' },
        keyCombo: { type: 'string', description: 'Button combo to enter P-settings (e.g. "Hold Power + Mode for 3s").' },
        entrySteps: { type: 'array', items: { type: 'string' }, description: 'Steps to enter menu.' },
        navigationSteps: { type: 'array', items: { type: 'string' }, description: 'Steps to cycle & change values.' },
        saveExitSteps: { type: 'array', items: { type: 'string' }, description: 'Steps to save & exit.' },
        safetyWarning: { type: 'string', description: 'Safety warning about voltage/magnet pole settings.' },
        settings: {
          type: 'array',
          description: 'List of P-codes.',
          items: {
            type: 'object',
            properties: {
              code: { type: 'string', description: 'P-code such as "P01".' },
              name: { type: 'string', description: 'Parameter name.' },
              range: { type: 'string', description: 'Allowed value range.' },
              defaultValue: { type: 'string', description: 'Factory default value.' },
              meaning: { type: 'string', description: 'What the setting controls.' },
              risk: { type: 'string', description: '"safe", "caution", or "advanced".' },
            },
            required: ['code', 'name', 'range', 'defaultValue', 'meaning', 'risk'],
          },
        },
        status: { type: 'string', description: '"published" or "draft".' },
      },
      required: ['brand', 'modelFamily', 'displayType', 'summary', 'keyCombo', 'settings'],
    },
  },
];

export const SHOP_AGENT_TOOLS = [
  { type: 'google_search' as const },
  ...SHOP_AGENT_CORE_TOOLS,
];

export function extractShopAgentInteractionOutput(interaction: {
  steps?: unknown[];
  output_text?: string;
}): Omit<ShopAgentResponsePayload, 'ok' | 'model'> {
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  const textParts: string[] = [];
  const thoughtSummaries: string[] = [];
  const searchQueries: string[] = [];
  const sourcesMap = new Map<string, ShopAgentCitation>();
  const toolCalls: ShopAgentRawToolCall[] = [];
  const proofSteps: ShopAgentProofStep[] = [];

  for (const rawStep of steps) {
    if (!rawStep || typeof rawStep !== 'object') continue;
    const step = rawStep as Record<string, unknown>;
    const stepType = String(step.type ?? '');

    if (stepType === 'thought') {
      if (Array.isArray(step.summary)) {
        const text = step.summary
          .filter(
            (part): part is { type: 'text'; text: string } =>
              Boolean(
                part &&
                  typeof part === 'object' &&
                  (part as Record<string, unknown>).type === 'text' &&
                  typeof (part as Record<string, unknown>).text === 'string',
              ),
          )
          .map((part) => part.text.trim())
          .filter(Boolean)
          .join('\n');
        if (text) {
          thoughtSummaries.push(text);
          proofSteps.push({
            kind: 'thought',
            label: 'Evaluated workshop context & technical specs',
            detail: text.slice(0, 280),
          });
        }
      }
      continue;
    }

    if (stepType === 'google_search_call') {
      const queriesRaw =
        Array.isArray(step.queries)
          ? step.queries
          : Array.isArray(step.search_queries)
            ? step.search_queries
            : typeof step.query === 'string'
              ? [step.query]
              : step.arguments && typeof step.arguments === 'object' && Array.isArray((step.arguments as Record<string, unknown>).queries)
                ? ((step.arguments as Record<string, unknown>).queries as unknown[])
                : [];
      const extracted = queriesRaw
        .map((q) => String(q ?? '').trim())
        .filter(Boolean)
        .slice(0, 6);
      for (const q of extracted) {
        if (!searchQueries.includes(q)) {
          searchQueries.push(q);
        }
      }
      proofSteps.push({
        kind: 'search',
        label:
          extracted.length > 0
            ? `Searched web: ${extracted.join(' · ')}`
            : 'Searched manufacturer manuals & technical specs',
      });
      continue;
    }

    if (stepType === 'url_context_call') {
      const urlsRaw = Array.isArray(step.urls) ? step.urls.map(String).filter(Boolean) : [];
      proofSteps.push({
        kind: 'url_fetch',
        label:
          urlsRaw.length > 0
            ? `Inspected reference URL: ${urlsRaw[0]}`
            : 'Inspected provided manual URL',
      });
      continue;
    }

    if (stepType === 'function_call') {
      const name = typeof step.name === 'string' ? step.name : '';
      if (ALLOWED_AGENT_TOOL_NAMES.has(name)) {
        const id =
          typeof step.id === 'string' && step.id.trim()
            ? step.id.trim()
            : `call-${toolCalls.length + 1}`;
        const rawArgs = step.arguments;
        let parsedArgs: Record<string, unknown> = {};
        if (rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)) {
          parsedArgs = rawArgs as Record<string, unknown>;
        } else if (typeof rawArgs === 'string') {
          try {
            const json = JSON.parse(rawArgs);
            if (json && typeof json === 'object' && !Array.isArray(json)) {
              parsedArgs = json as Record<string, unknown>;
            }
          } catch {
            parsedArgs = {};
          }
        }
        toolCalls.push({ id, name, arguments: parsedArgs });
        const titleHint = String(
          parsedArgs.title ?? parsedArgs.referenceId ?? parsedArgs.code ?? parsedArgs.modelFamily ?? '',
        ).trim();
        proofSteps.push({
          kind: 'tool_call',
          label: titleHint ? `Prepared action: ${name} (${titleHint})` : `Prepared action: ${name}`,
        });
      }
      continue;
    }

    if (stepType === 'model_output' && Array.isArray(step.content)) {
      for (const rawBlock of step.content) {
        if (!rawBlock || typeof rawBlock !== 'object') continue;
        const block = rawBlock as Record<string, unknown>;
        if (block.type === 'text' && typeof block.text === 'string') {
          if (block.text.trim()) {
            textParts.push(block.text);
          }
          if (Array.isArray(block.annotations)) {
            for (const rawAnn of block.annotations) {
              if (!rawAnn || typeof rawAnn !== 'object') continue;
              const ann = rawAnn as Record<string, unknown>;
              if (ann.type === 'url_citation') {
                const safeUrl = sanitizeHttpCitationUrl(ann.url);
                if (safeUrl && !sourcesMap.has(safeUrl)) {
                  const fallbackHost = (() => {
                    try {
                      return new URL(safeUrl).hostname.replace(/^www\./, '');
                    } catch {
                      return 'Web Source';
                    }
                  })();
                  sourcesMap.set(safeUrl, {
                    url: safeUrl,
                    title:
                      typeof ann.title === 'string' && ann.title.trim()
                        ? ann.title.trim().slice(0, 140)
                        : fallbackHost,
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  const combinedText =
    textParts.length > 0
      ? textParts.join('\n\n').trim()
      : typeof interaction.output_text === 'string'
        ? interaction.output_text.trim()
        : '';

  return {
    outputText: combinedText,
    thoughtSummaries,
    searchQueries,
    sources: Array.from(sourcesMap.values()).slice(0, 12),
    toolCalls,
    proofSteps,
    rawModelSteps: steps,
  };
}

export async function runShopAgentTurn(params: {
  request: ShopAgentRequestPayload;
  businessName: string;
  serverPdfs: readonly ServerPdfItem[];
}): Promise<ShopAgentResponsePayload> {
  const ai = getGeminiClient();
  const systemInstruction = buildShopAgentSystemInstruction({
    businessName: params.businessName,
    workspace: params.request.workspace,
    serverPdfs: params.serverPdfs,
    defaultPublishStatus: params.request.defaultPublishStatus,
  });

  // Construct stateless input steps (store: false ensures customer booking details are never stored server-side)
  const inputSteps: unknown[] = [];

  for (const turn of params.request.history) {
    if (turn.role === 'user') {
      inputSteps.push({
        type: 'user_input',
        content: [{ type: 'text', text: turn.text }],
      });
    } else {
      inputSteps.push({
        type: 'model_output',
        content: [{ type: 'text', text: turn.text }],
      });
    }
  }

  if (params.request.continuation) {
    inputSteps.push({
      type: 'user_input',
      content: [{ type: 'text', text: params.request.continuation.priorUserPrompt }],
    });
    inputSteps.push(...params.request.continuation.priorModelSteps);
    for (const res of params.request.continuation.toolResults) {
      inputSteps.push({
        type: 'function_result',
        call_id: res.callId,
        name: res.name,
        result: JSON.stringify(res.result),
      });
    }
  } else {
    inputSteps.push({
      type: 'user_input',
      content: [{ type: 'text', text: params.request.prompt }],
    });
  }

  const executionPlan: Array<{
    model: string;
    tools: readonly unknown[];
    thinkingLevel?: 'medium';
  }> = [
    // Primary attempt: Gemini 4 Hydrogen with Google Search + URL Context + all 6 workshop tools
    {
      model: SHOP_AGENT_MODEL,
      tools: params.request.continuation ? SHOP_AGENT_CORE_TOOLS : SHOP_AGENT_TOOLS,
      thinkingLevel: 'medium',
    },
    // Automatic fallback when free-tier API key lacks Google Search grounding quota (429)
    ...(!params.request.continuation
      ? [
          {
            model: SHOP_AGENT_MODEL,
            tools: SHOP_AGENT_CORE_TOOLS,
            thinkingLevel: 'medium' as const,
          },
        ]
      : []),
    // Final burst rate-limit fallback to Gemini 3.5 Flash Lite with URL Context + workshop tools
    {
      model: SHOP_AGENT_FALLBACK_MODEL,
      tools: SHOP_AGENT_CORE_TOOLS,
    },
  ];

  let lastErr: unknown;
  for (let i = 0; i < executionPlan.length; i += 1) {
    const planStep = executionPlan[i];
    for (let transientAttempt = 0; transientAttempt < 2; transientAttempt += 1) {
      try {
        const interaction = await ai.interactions.create({
          model: planStep.model,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          input: inputSteps as any,
          system_instruction: systemInstruction,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          tools: planStep.tools as any,
          ...(planStep.thinkingLevel
            ? { generation_config: { thinking_level: planStep.thinkingLevel } }
            : {}),
          store: false,
        });

        const extracted = extractShopAgentInteractionOutput(
          interaction as unknown as { steps?: unknown[]; output_text?: string },
        );

        return {
          ok: true,
          model: planStep.model,
          ...extracted,
        };
      } catch (err) {
        lastErr = err;
        if (transientAttempt === 0 && isTransientError(err)) {
          await sleep(500);
          continue;
        }
        break;
      }
    }

    // Only advance to the next fallback plan if the error was a 429 / search-grounding quota restriction
    if (i < executionPlan.length - 1 && shouldRetryWithoutGoogleSearch(lastErr)) {
      continue;
    }
    throw lastErr instanceof Error ? lastErr : new Error('Shop Agent interaction failed.');
  }

  throw lastErr instanceof Error ? lastErr : new Error('Shop Agent interaction failed.');
}

