import type {
  AgentWorkspaceSnapshot,
  ShopAgentCitation,
  ShopAgentRawToolCall,
} from '../utils/shopAgentUtils.ts';
import {
  loadSavedServerPdfs,
  mergeServerPdfs,
  parseServerPdfJsonResponse,
  type ServerPdfOption,
} from '../utils/serverPdfCatalog.ts';

export interface ShopAgentConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ShopAgentProofStep {
  kind: 'search' | 'url_fetch' | 'thought' | 'tool_call';
  label: string;
  detail?: string;
}

export interface ShopAgentToolResultPayload {
  callId: string;
  name: string;
  result: Record<string, unknown>;
}

export interface ShopAgentTurnApiResult {
  ok: true;
  model: string;
  outputText: string;
  thoughtSummaries: string[];
  searchQueries: string[];
  sources: ShopAgentCitation[];
  toolCalls: ShopAgentRawToolCall[];
  proofSteps: ShopAgentProofStep[];
  rawModelSteps: unknown[];
  serverPdfs: ServerPdfOption[];
}

export async function callShopAgentApi(params: {
  idToken: string;
  prompt?: string;
  history: ShopAgentConversationTurn[];
  workspace: AgentWorkspaceSnapshot;
  defaultPublishStatus: 'published' | 'draft';
  continuation?: {
    priorUserPrompt: string;
    priorModelSteps: unknown[];
    toolResults: ShopAgentToolResultPayload[];
  };
}): Promise<ShopAgentTurnApiResult> {
  const response = await fetch('/api/admin/agent', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
      'X-Firebase-Id-Token': params.idToken,
    },
    body: JSON.stringify({
      idToken: params.idToken,
      prompt: params.prompt ?? '',
      history: params.history,
      workspace: params.workspace,
      defaultPublishStatus: params.defaultPublishStatus,
      ...(params.continuation ? { continuation: params.continuation } : {}),
    }),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Shop Agent returned an invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok || payload.ok !== true) {
    const message =
      typeof payload.error === 'string' && payload.error.trim()
        ? payload.error.trim()
        : `Shop Agent request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }

  return {
    ok: true,
    model: typeof payload.model === 'string' ? payload.model : 'gemini-4-hydrogen',
    outputText: typeof payload.outputText === 'string' ? payload.outputText : '',
    thoughtSummaries: Array.isArray(payload.thoughtSummaries)
      ? payload.thoughtSummaries.map(String)
      : [],
    searchQueries: Array.isArray(payload.searchQueries)
      ? payload.searchQueries.map(String)
      : [],
    sources: Array.isArray(payload.sources)
      ? (payload.sources as ShopAgentCitation[])
      : [],
    toolCalls: Array.isArray(payload.toolCalls)
      ? (payload.toolCalls as ShopAgentRawToolCall[])
      : [],
    proofSteps: Array.isArray(payload.proofSteps)
      ? (payload.proofSteps as ShopAgentProofStep[])
      : [],
    rawModelSteps: Array.isArray(payload.rawModelSteps) ? payload.rawModelSteps : [],
    serverPdfs: Array.isArray(payload.serverPdfs)
      ? (payload.serverPdfs as ServerPdfOption[])
      : [],
  };
}

export async function loadInitialServerPdfs(): Promise<ServerPdfOption[]> {
  const saved = loadSavedServerPdfs();
  for (const endpoint of ['/api/server-pdfs', '/pdfs-manifest.json']) {
    try {
      const resp = await fetch(endpoint, { cache: 'no-store' });
      if (!resp.ok) continue;
      const bodyText = await resp.text();
      const parsed = parseServerPdfJsonResponse(resp.headers.get('content-type'), bodyText);
      if (parsed) {
        return mergeServerPdfs(parsed, saved);
      }
    } catch {
      // Try next fallback
    }
  }
  return saved;
}
