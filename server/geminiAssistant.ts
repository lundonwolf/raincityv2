import type { IncomingMessage, Server as HttpServer } from 'node:http';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type GenerateContentResponse,
  type LiveServerMessage,
  type Session,
} from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  buildScooterAssistantSystemInstruction,
  formatGeminiErrorMessage,
  resolveChatModel,
  resolveLiveVoice,
  sanitizeChatHistory,
  type AssistantChatModel,
  type SanitizedChatTurn,
} from '../src/utils/assistantUtils';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAllowedWebSocketOrigin } from './securityGuards';
import { cleanCandidateApiKey, loadAndResolveGeminiEnv } from './geminiEnv';
import { getLiveSeoRuntime } from './seoRuntime';

const __assistantDir = path.dirname(fileURLToPath(import.meta.url));
const __projectRoot = path.resolve(__assistantDir, '..');

const MAX_LIVE_SESSIONS_PER_IP = 3;
const MAX_LIVE_SESSIONS_GLOBAL = 25;

export const GEMINI_LIVE_API_VERSION = 'v1beta';

function getGeminiClient(apiVersion?: string): GoogleGenAI {
  let apiKey = cleanCandidateApiKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    apiKey = loadAndResolveGeminiEnv({ rootDirs: [__projectRoot, process.cwd()] });
  }
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getUpgradeClientIp(request: IncomingMessage): string {
  const xff = request.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff[0]) {
    return xff[0].split(',')[0].trim();
  }
  return request.socket.remoteAddress ?? 'unknown';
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

export interface ChatStreamRequest {
  messages: SanitizedChatTurn[];
  model: AssistantChatModel;
}

/**
 * Parses and sanitizes chat requests. Any client-supplied systemInstruction is intentionally
 * ignored so the server remains the sole authority over assistant behavior and business facts.
 */
export function parseChatRequestBody(body: unknown): ChatStreamRequest {
  const record = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const messages = sanitizeChatHistory(record.messages, 24, 2500);
  const model = resolveChatModel(record.model);
  return { messages, model };
}

export async function streamScooterChat(
  request: ChatStreamRequest,
  onDelta: (delta: string) => void,
): Promise<void> {
  if (request.messages.length === 0) {
    throw new Error('Please enter a message to start chatting.');
  }

  const lastTurn = request.messages[request.messages.length - 1];
  if (lastTurn.role !== 'user') {
    throw new Error('The latest message must come from the rider.');
  }

  const ai = getGeminiClient();
  const runtime = await getLiveSeoRuntime();
  const systemInstruction = buildScooterAssistantSystemInstruction(
    runtime.siteSettings,
    runtime.services,
    'chat',
  );

  const priorHistory = request.messages.slice(0, -1).map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const chat = ai.chats.create({
        model: request.model,
        history: priorHistory,
        config: {
          systemInstruction,
          ...(request.model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      const streamResponse = await chat.sendMessageStream({
        message: lastTurn.text,
      });

      for await (const chunk of streamResponse) {
        const responseChunk = chunk as GenerateContentResponse;
        const delta = responseChunk.text ?? '';
        if (delta) {
          onDelta(delta);
        }
      }
      return;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientError(err)) {
        await sleep(500 * attempt);
        continue;
      }
      console.error(
        `[Gemini Chat] model=${request.model} failed:`,
        err instanceof Error ? err.message : String(err),
      );
      throw err;
    }
  }

  throw lastError;
}

interface LiveClientPayload {
  type?: string;
  voiceName?: string;
  audio?: string;
  text?: string;
}

function safeSendWs(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveVoiceWebSocket(httpServer: HttpServer): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
  const activeByIp = new Map<string, number>();
  let totalActiveConnections = 0;

  httpServer.on('upgrade', (request, socket, head) => {
    const pathname = (request.url ?? '').split('?')[0];
    if (pathname !== '/api/live') {
      return;
    }

    const forwardedHost = Array.isArray(request.headers['x-forwarded-host'])
      ? request.headers['x-forwarded-host'][0]
      : request.headers['x-forwarded-host'];

    if (
      !isAllowedWebSocketOrigin(
        request.headers.origin,
        request.headers.host,
        forwardedHost,
        process.env.APP_URL,
      )
    ) {
      socket.write(
        'HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\nCross-origin live voice requests are not permitted.\n',
      );
      socket.destroy();
      return;
    }

    const clientIp = getUpgradeClientIp(request);
    const currentIpCount = activeByIp.get(clientIp) ?? 0;
    if (
      totalActiveConnections >= MAX_LIVE_SESSIONS_GLOBAL ||
      currentIpCount >= MAX_LIVE_SESSIONS_PER_IP
    ) {
      socket.write(
        'HTTP/1.1 429 Too Many Requests\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\nToo many active live voice sessions. Please try again shortly.\n',
      );
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (clientWs, request) => {
    const clientIp = getUpgradeClientIp(request);
    totalActiveConnections += 1;
    activeByIp.set(clientIp, (activeByIp.get(clientIp) ?? 0) + 1);

    let slotReleased = false;
    const releaseConnectionSlot = () => {
      if (slotReleased) return;
      slotReleased = true;
      totalActiveConnections = Math.max(0, totalActiveConnections - 1);
      const remaining = (activeByIp.get(clientIp) ?? 1) - 1;
      if (remaining <= 0) {
        activeByIp.delete(clientIp);
      } else {
        activeByIp.set(clientIp, remaining);
      }
    };

    let sessionPromise: Promise<Session> | null = null;
    let activeSession: Session | null = null;
    let closed = false;

    const cleanupSession = () => {
      releaseConnectionSlot();
      if (closed) return;
      closed = true;
      const sessionToClose = activeSession;
      activeSession = null;
      if (sessionToClose) {
        try {
          sessionToClose.close();
        } catch {
          // Ignore close errors during teardown
        }
      } else if (sessionPromise) {
        sessionPromise
          .then((session) => {
            try {
              session.close();
            } catch {
              // Ignore close errors
            }
          })
          .catch(() => {});
      }
      sessionPromise = null;
    };

    const startLiveSession = (voiceRaw: unknown) => {
      if (sessionPromise || closed) return;

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient(GEMINI_LIVE_API_VERSION);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Server configuration error';
        safeSendWs(clientWs, { type: 'error', message: formatGeminiErrorMessage(message) });
        return;
      }

      const voiceName = resolveLiveVoice(voiceRaw);
      let readySent = false;
      let errorSent = false;

      const sendLiveError = (rawMessage: string) => {
        if (closed || errorSent) return;
        errorSent = true;
        console.error('[Gemini Live] session error:', rawMessage);
        safeSendWs(clientWs, { type: 'error', message: formatGeminiErrorMessage(rawMessage) });
      };

      sessionPromise = getLiveSeoRuntime()
        .then((runtime) => {
          if (closed) {
            throw new Error('Live session closed before connecting.');
          }
          const systemInstruction = buildScooterAssistantSystemInstruction(
            runtime.siteSettings,
            runtime.services,
            'voice',
          );
          return ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const serverContent = message.serverContent;
                if (!serverContent) return;

                if (serverContent.interrupted) {
                  safeSendWs(clientWs, { type: 'interrupted' });
                }

                if (serverContent.inputTranscription?.text) {
                  safeSendWs(clientWs, {
                    type: 'input_transcript',
                    text: serverContent.inputTranscription.text,
                    finished: Boolean(serverContent.inputTranscription.finished),
                  });
                }

                if (serverContent.outputTranscription?.text) {
                  safeSendWs(clientWs, {
                    type: 'output_transcript',
                    text: serverContent.outputTranscription.text,
                    finished: Boolean(serverContent.outputTranscription.finished),
                  });
                }

                for (const part of serverContent.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSendWs(clientWs, {
                      type: 'audio',
                      audio: part.inlineData.data,
                    });
                  }
                }

                if (serverContent.turnComplete) {
                  safeSendWs(clientWs, { type: 'turn_complete' });
                }
              },
              onerror: (event) => {
                if (closed) return;
                const detail =
                  typeof (event as { message?: unknown })?.message === 'string'
                    ? (event as { message: string }).message
                    : 'Live voice session encountered a connection error.';
                sendLiveError(detail);
              },
              onclose: (event) => {
                const closeCode = (event as { code?: number })?.code;
                const closeReason =
                  typeof (event as { reason?: unknown })?.reason === 'string'
                    ? (event as { reason: string }).reason.trim()
                    : '';
                if (!closed && closeReason && closeCode !== 1000 && closeCode !== 1005) {
                  sendLiveError(closeReason);
                } else if (!closed && !errorSent) {
                  safeSendWs(clientWs, { type: 'closed' });
                }
                cleanupSession();
              },
            },
          });
        })
        .then((session) => {
          if (closed) {
            try {
              session.close();
            } catch {
              // Ignore
            }
            return session;
          }
          activeSession = session;
          if (!readySent) {
            readySent = true;
            safeSendWs(clientWs, { type: 'ready', voiceName, model: 'gemini-3.8-live' });
          }
          return session;
        })
        .catch((err) => {
          const message = err instanceof Error ? err.message : String(err);
          sendLiveError(message);
          cleanupSession();
          throw err;
        });
    };

    clientWs.on('message', (rawData) => {
      if (closed) return;
      let payload: LiveClientPayload;
      try {
        payload = JSON.parse(rawData.toString()) as LiveClientPayload;
      } catch {
        return;
      }

      if (payload.type === 'start') {
        startLiveSession(payload.voiceName);
        return;
      }

      if (payload.type === 'stop') {
        cleanupSession();
        return;
      }

      if (payload.type === 'audio' && typeof payload.audio === 'string' && payload.audio.length > 0) {
        if (!sessionPromise) return;
        const audioBase64 = payload.audio;
        sessionPromise
          .then((session) => {
            if (!closed) {
              session.sendRealtimeInput({
                audio: { data: audioBase64, mimeType: 'audio/pcm;rate=16000' },
              });
            }
          })
          .catch(() => {});
        return;
      }

      if (payload.type === 'text' && typeof payload.text === 'string' && payload.text.trim()) {
        if (!sessionPromise) return;
        const text = payload.text.trim().slice(0, 1000);
        sessionPromise
          .then((session) => {
            if (!closed) {
              session.sendRealtimeInput({ text });
            }
          })
          .catch(() => {});
      }
    });

    clientWs.on('close', cleanupSession);
    clientWs.on('error', cleanupSession);
  });
}
