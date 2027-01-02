'use client';

import { useEffect, useRef, useState } from 'react';
import { saveMeetingNotesAction } from '@/app/actions';
import { Section, SectionHead, btnPrimary, btnSecondary, cx } from '@/components/ui';
import { TRANSCRIBE_WS_BASE } from '@/features/meetings/transcribe';

type Source = 'mic' | 'tab';
type Phase = 'idle' | 'starting' | 'recording' | 'stopping';
type Mode = 'gemini' | 'browser';

type TokenResponse = {
  token?: string;
  setup?: Record<string, unknown>;
  error?: string;
};

type ServerContent = {
  interimInputTranscription?: { text?: string };
  inputTranscription?: { text?: string };
  turnComplete?: boolean;
};

type PcmState = {
  buf: Float32Array;
  pos: number;
  ratio: number;
  out: number[];
};

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; 0: RecognitionAlternative; length: number };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type RecognitionErrorEvent = { error?: string };
type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
};
type RecognitionCtor = new () => RecognitionLike;

const TARGET_RATE = 16_000;
const CHUNK_SAMPLES = 1_600; // 100 ms at 16 kHz
const SESSION_ROTATE_MS = 9 * 60_000; // Gemini Transcribe Live caps one session at 10 minutes
const MAX_TRANSCRIPT = 40_000;
const MAX_PENDING_CHUNKS = 200;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function messageText(data: unknown): Promise<string> {
  if (typeof data === 'string') return data;
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (data instanceof Blob) return data.text();
  return String(data);
}

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function appendFinal(prev: string, text: string): string {
  const trimmed = prev.trimEnd();
  return `${trimmed ? `${trimmed} ` : ''}${text.trim()}`.slice(0, MAX_TRANSCRIPT);
}

export function LiveRecorder({
  meetingId,
  initialTranscript,
}: {
  meetingId: string;
  initialTranscript: string;
}) {
  const [source, setSource] = useState<Source>('mic');
  const [phase, setPhase] = useState<Phase>('idle');
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [transcript, setTranscript] = useState(initialTranscript);
  const [interim, setInterim] = useState('');
  const [elapsed, setElapsed] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmStateRef = useRef<PcmState | null>(null);
  const pendingRef = useRef<Uint8Array[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReadyRef = useRef(false);
  const recordingRef = useRef(false);
  const modeRef = useRef<Mode | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const rotateTimerRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== 'recording') return;
    const id = window.setInterval(() => {
      if (startedAtRef.current) {
        setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 1_000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    return () => {
      recordingRef.current = false;
      if (rotateTimerRef.current) window.clearTimeout(rotateTimerRef.current);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      const ws = wsRef.current;
      wsRef.current = null;
      wsReadyRef.current = false;
      if (ws) {
        try {
          ws.close(1000);
        } catch {
          /* ignore */
        }
      }
      if (processorRef.current) {
        processorRef.current.onaudioprocess = null;
        try {
          processorRef.current.disconnect();
        } catch {
          /* ignore */
        }
      }
      try {
        mediaSourceRef.current?.disconnect();
      } catch {
        /* ignore */
      }
      void audioCtxRef.current?.close().catch(() => {});
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const rec = recognitionRef.current;
      if (rec) {
        rec.onend = null;
        rec.onerror = null;
        rec.onresult = null;
        try {
          rec.abort();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  function handleServerContent(content: ServerContent) {
    if (content.interimInputTranscription?.text) {
      setInterim(content.interimInputTranscription.text);
    }
    if (content.inputTranscription?.text) {
      const text = content.inputTranscription.text.trim();
      if (text) setTranscript((prev) => appendFinal(prev, text));
      setInterim('');
    }
    if (content.turnComplete) setInterim('');
  }

  function sendAudioChunk(ws: WebSocket, chunk: Uint8Array) {
    ws.send(
      JSON.stringify({
        realtimeInput: {
          audio: { data: toBase64(chunk), mimeType: 'audio/pcm;rate=16000' },
        },
      })
    );
  }

  function emitChunk(chunk: Uint8Array) {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && wsReadyRef.current) {
      sendAudioChunk(ws, chunk);
      return;
    }
    pendingRef.current.push(chunk);
    if (pendingRef.current.length > MAX_PENDING_CHUNKS) pendingRef.current.shift();
  }

  function flushPending(ws: WebSocket) {
    const pending = pendingRef.current;
    pendingRef.current = [];
    for (const chunk of pending) {
      if (ws.readyState === WebSocket.OPEN) sendAudioChunk(ws, chunk);
    }
  }

  function pushSamples(input: Float32Array) {
    const state = pcmStateRef.current;
    if (!state) return;
    const merged = new Float32Array(state.buf.length + input.length);
    merged.set(state.buf);
    merged.set(input, state.buf.length);

    let pos = state.pos;
    while (pos + 1 < merged.length) {
      const i0 = Math.floor(pos);
      const frac = pos - i0;
      const value = merged[i0] * (1 - frac) + merged[i0 + 1] * frac;
      state.out.push(Math.max(-32768, Math.min(32767, Math.round(value * 32767))));
      pos += state.ratio;
    }
    const drop = Math.floor(pos);
    if (drop > 0) {
      state.buf = merged.slice(drop);
      state.pos = pos - drop;
    } else {
      state.buf = merged;
      state.pos = pos;
    }

    while (state.out.length >= CHUNK_SAMPLES) {
      const samples = state.out.splice(0, CHUNK_SAMPLES);
      const bytes = new Uint8Array(samples.length * 2);
      for (let i = 0; i < samples.length; i++) {
        const value = samples[i];
        bytes[i * 2] = value & 0xff;
        bytes[i * 2 + 1] = (value >> 8) & 0xff;
      }
      emitChunk(bytes);
    }
  }

  function startPcmPipeline(stream: MediaStream) {
    const AudioCtor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) throw new Error('Browser ini tidak mendukung Web Audio API.');
    let ctx: AudioContext;
    try {
      ctx = new AudioCtor({ sampleRate: TARGET_RATE });
    } catch {
      ctx = new AudioCtor();
    }
    audioCtxRef.current = ctx;
    const mediaSource = ctx.createMediaStreamSource(stream);
    mediaSourceRef.current = mediaSource;
    // shortcut: ScriptProcessorNode is deprecated but broadly supported; move to AudioWorklet if browsers drop it.
    const processor = ctx.createScriptProcessor(2048, 1, 1);
    processorRef.current = processor;
    pcmStateRef.current = {
      buf: new Float32Array(0),
      pos: 0,
      ratio: ctx.sampleRate / TARGET_RATE,
      out: [],
    };
    processor.onaudioprocess = (event) => {
      if (!recordingRef.current) return;
      pushSamples(event.inputBuffer.getChannelData(0));
    };
    const mute = ctx.createGain();
    mute.gain.value = 0;
    mediaSource.connect(processor);
    processor.connect(mute);
    mute.connect(ctx.destination);
    void ctx.resume();
  }

  function stopMedia() {
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        /* ignore */
      }
      processorRef.current = null;
    }
    try {
      mediaSourceRef.current?.disconnect();
    } catch {
      /* ignore */
    }
    mediaSourceRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    pcmStateRef.current = null;
    pendingRef.current = [];
  }

  function stopBrowserRecognition() {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (!rec) return;
    rec.onend = null;
    rec.onerror = null;
    try {
      rec.stop();
    } catch {
      /* ignore */
    }
  }

  function startBrowserRecognition() {
    const w = window as unknown as {
      SpeechRecognition?: RecognitionCtor;
      webkitSpeechRecognition?: RecognitionCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      throw new Error(
        'Browser ini tidak mendukung pengenalan suara. Ketik atau tempel transkrip secara manual.'
      );
    }
    const recognition = new Ctor();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let pendingInterim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          const trimmed = text.trim();
          if (trimmed) setTranscript((prev) => appendFinal(prev, trimmed));
        } else {
          pendingInterim += text;
        }
      }
      setInterim(pendingInterim.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        recordingRef.current = false;
        recognitionRef.current = null;
        setPhase('idle');
        setStatusText('');
        setError('Izin mikrofon ditolak. Izinkan akses mikrofon lalu coba lagi.');
        return;
      }
      setError(
        `Pengenalan suara browser berhenti (${event.error ?? 'galat'}). Kamu masih bisa mengetik manual.`
      );
    };
    recognition.onend = () => {
      if (recordingRef.current && modeRef.current === 'browser') {
        try {
          recognition.start();
        } catch {
          /* ignore */
        }
      }
    };
    recognition.start();
    recognitionRef.current = recognition;
  }

  async function connectGemini(): Promise<void> {
    const response = await fetch(`/api/meetings/${meetingId}/transcribe-token`, {
      method: 'POST',
    });
    const data = (await response.json().catch(() => ({}))) as TokenResponse;
    if (!response.ok || !data.token || !data.setup) {
      throw new Error(data.error || 'Token transkripsi gagal dibuat');
    }
    const token = data.token;
    const setup = data.setup;

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(
        `${TRANSCRIBE_WS_BASE}?access_token=${encodeURIComponent(token)}`
      );
      ws.binaryType = 'arraybuffer';
      let ready = false;
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          ws.close();
        } catch {
          /* ignore */
        }
        reject(new Error('Koneksi transkripsi waktu habis'));
      }, 10_000);

      const finish = (failure?: Error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (failure) reject(failure);
        else resolve();
      };

      ws.onopen = () => {
        ws.send(JSON.stringify({ setup }));
      };

      ws.onmessage = (event) => {
        void (async () => {
          let raw: string;
          try {
            raw = await messageText(event.data);
          } catch {
            return;
          }
          let message: {
            setupComplete?: boolean;
            serverContent?: ServerContent;
            error?: { message?: string };
          };
          try {
            message = JSON.parse(raw) as typeof message;
          } catch {
            return;
          }
          if (message.setupComplete) {
            ready = true;
            wsRef.current = ws;
            wsReadyRef.current = true;
            if (recordingRef.current) flushPending(ws);
            finish();
            return;
          }
          if (message.serverContent) handleServerContent(message.serverContent);
          if (message.error) {
            console.error('[transcribe]', message.error.message);
            if (!ready) finish(new Error(message.error.message || 'Galat transkripsi'));
          }
        })();
      };

      ws.onerror = () => {
        if (!ready) finish(new Error('Koneksi transkripsi gagal'));
      };

      ws.onclose = () => {
        if (!ready) {
          finish(new Error('Koneksi transkripsi tertutup'));
          return;
        }
        if (wsRef.current === ws) {
          wsRef.current = null;
          wsReadyRef.current = false;
        }
        if (recordingRef.current && modeRef.current === 'gemini') {
          if (rotateTimerRef.current) {
            window.clearTimeout(rotateTimerRef.current);
            rotateTimerRef.current = null;
          }
          scheduleReconnect();
        }
      };
    });
  }

  function abortWithError(message: string) {
    recordingRef.current = false;
    if (rotateTimerRef.current) window.clearTimeout(rotateTimerRef.current);
    if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
    rotateTimerRef.current = null;
    reconnectTimerRef.current = null;
    const rec = recognitionRef.current;
    if (rec) {
      rec.onend = null;
      rec.onerror = null;
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    }
    recognitionRef.current = null;
    wsReadyRef.current = false;
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        ws.close(1000);
      } catch {
        /* ignore */
      }
    }
    stopMedia();
    setInterim('');
    setPhase('idle');
    setStatusText('');
    setError(message);
  }

  function scheduleRotation() {
    if (rotateTimerRef.current) window.clearTimeout(rotateTimerRef.current);
    rotateTimerRef.current = window.setTimeout(() => {
      void rotateSession();
    }, SESSION_ROTATE_MS);
  }

  async function rotateSession() {
    if (!recordingRef.current || modeRef.current !== 'gemini') return;
    if (reconnectTimerRef.current) return;
    wsReadyRef.current = false;
    const old = wsRef.current;
    wsRef.current = null;
    if (old) {
      try {
        old.close(1000);
      } catch {
        /* ignore */
      }
    }
    setStatusText('Menyambung ulang transkripsi (batas sesi 10 menit)...');
    try {
      await connectGemini();
      if (!recordingRef.current) {
        const ws = wsRef.current as WebSocket | null;
        wsRef.current = null;
        wsReadyRef.current = false;
        if (ws) {
          try {
            ws.close(1000);
          } catch {
            /* ignore */
          }
        }
        return;
      }
      setStatusText('Mendengarkan lewat Gemini Transcribe Live.');
      scheduleRotation();
    } catch {
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (!recordingRef.current || modeRef.current !== 'gemini') return;
    if (reconnectTimerRef.current) return;
    const attempt = reconnectAttemptsRef.current + 1;
    if (attempt > 3) {
      abortWithError(
        'Transkripsi Gemini terputus. Transkrip sejauh ini tetap aman; periksa lalu simpan atau coba lagi.'
      );
      return;
    }
    reconnectAttemptsRef.current = attempt;
    setStatusText(`Menyambung ulang transkripsi (${attempt}/3)...`);
    reconnectTimerRef.current = window.setTimeout(() => {
      reconnectTimerRef.current = null;
      void (async () => {
        if (!recordingRef.current || modeRef.current !== 'gemini') return;
        try {
          await connectGemini();
          if (!recordingRef.current) return;
          reconnectAttemptsRef.current = 0;
          setStatusText('Mendengarkan lewat Gemini Transcribe Live.');
          scheduleRotation();
        } catch {
          scheduleReconnect();
        }
      })();
    }, attempt * 1_500);
  }

  async function start() {
    if (phase !== 'idle') return;
    setError('');
    setNotice('');
    setInterim('');
    setPhase('starting');
    recordingRef.current = true;
    reconnectAttemptsRef.current = 0;
    startedAtRef.current = null;

    let stream: MediaStream | null = null;
    try {
      if (source === 'mic') {
        setStatusText('Menyiapkan mikrofon...');
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        setStatusText('Pilih tab rapat dan centang "Bagikan audio tab"...');
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        stream.getVideoTracks().forEach((track) => track.stop());
        if (stream.getAudioTracks().length === 0) {
          stream.getTracks().forEach((track) => track.stop());
          throw new Error(
            'Audio tab tidak ikut dibagikan. Coba lagi dan centang "Bagikan audio tab".'
          );
        }
      }
      streamRef.current = stream;
      startPcmPipeline(stream);
      modeRef.current = 'gemini';
      setStatusText('Menyambung ke transkripsi Gemini...');

      try {
        await connectGemini();
        if (!recordingRef.current) return;
        startedAtRef.current = Date.now();
        setElapsed(0);
        setPhase('recording');
        setStatusText('Mendengarkan lewat Gemini Transcribe Live.');
        scheduleRotation();
      } catch (geminiError) {
        stopMedia();
        if (source !== 'mic') {
          throw new Error(
            'Transkripsi Gemini untuk audio tab tidak tersedia. Pilih Mikrofon lalu gunakan speaker, atau ketik transkrip manual.'
          );
        }
        try {
          modeRef.current = 'browser';
          startBrowserRecognition();
          startedAtRef.current = Date.now();
          setElapsed(0);
          setPhase('recording');
          setNotice(
            `Transkripsi Gemini tidak tersedia (${
              geminiError instanceof Error ? geminiError.message : 'galat'
            }); memakai pengenalan suara browser (khusus mikrofon, pakai speaker).`
          );
          setStatusText('Mendengarkan lewat Web Speech API browser (mode cadangan).');
        } catch (fallbackError) {
          throw fallbackError instanceof Error ? fallbackError : new Error('Gagal memulai');
        }
      }
    } catch (startError) {
      recordingRef.current = false;
      modeRef.current = null;
      stopMedia();
      stopBrowserRecognition();
      setPhase('idle');
      setStatusText('');
      setInterim('');
      setError(startError instanceof Error ? startError.message : 'Gagal memulai pencatatan');
    }
  }

  async function stop() {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    if (rotateTimerRef.current) window.clearTimeout(rotateTimerRef.current);
    if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
    rotateTimerRef.current = null;
    reconnectTimerRef.current = null;
    setPhase('stopping');
    setStatusText('Menyelesaikan transkrip...');

    if (modeRef.current === 'browser') {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      if (rec) {
        rec.onend = null;
        rec.onerror = null;
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      }
      await new Promise((resolve) => window.setTimeout(resolve, 400));
    } else {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN && wsReadyRef.current) {
        try {
          ws.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
        } catch {
          /* ignore */
        }
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1_800));
    }

    wsReadyRef.current = false;
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        ws.close(1000);
      } catch {
        /* ignore */
      }
    }
    stopMedia();
    stopBrowserRecognition();
    setInterim('');
    setPhase('idle');
    setStatusText('Rekaman berhenti. Periksa transkrip lalu simpan.');
    modeRef.current = null;
  }

  const busy = phase !== 'idle';
  const active = phase === 'recording';

  return (
    <div>
      <Section className="mt-8">
        <SectionHead
          title="Mulai mencatat"
          hint="suara diubah jadi teks langsung, lalu diringkas saat disimpan"
        />
        <div className="space-y-5 py-5">
          <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Sumber audio</legend>
            <label
              className={cx(
                'flex cursor-pointer gap-3 rounded-md border p-4 transition-colors',
                source === 'mic' ? 'border-brand bg-surface' : 'border-line hover:border-ink/25',
                busy && 'cursor-not-allowed opacity-60'
              )}
            >
              <input
                type="radio"
                name="source"
                value="mic"
                checked={source === 'mic'}
                onChange={() => setSource('mic')}
                className="mt-1 accent-[#0e3b2e]"
              />
              <span>
                <span className="block text-sm font-medium">Mikrofon (rapat tatap muka)</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">
                  Menangkap suara di sekitar perangkat ini.
                </span>
              </span>
            </label>
            <label
              className={cx(
                'flex cursor-pointer gap-3 rounded-md border p-4 transition-colors',
                source === 'tab' ? 'border-brand bg-surface' : 'border-line hover:border-ink/25',
                busy && 'cursor-not-allowed opacity-60'
              )}
            >
              <input
                type="radio"
                name="source"
                value="tab"
                checked={source === 'tab'}
                onChange={() => setSource('tab')}
                className="mt-1 accent-[#0e3b2e]"
              />
              <span>
                <span className="block text-sm font-medium">Audio tab (rapat online)</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">
                  Menangkap suara langsung dari tab Jitsi/Meet, tanpa speaker.
                </span>
              </span>
            </label>
          </fieldset>

          {source === 'mic' ? (
            <p
              role="note"
              className="border-l-2 border-warn bg-warn-soft px-4 py-3 text-[13px] leading-relaxed text-warn"
            >
              <strong className="font-medium">Pakai speaker, bukan headphone.</strong> Agar suara
              peserta rapat online dari perangkat ini ikut tertangkap mikrofon. Untuk rapat online,
              pilih Audio tab.
            </p>
          ) : (
            <p
              role="note"
              className="border-l-2 border-brand bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted"
            >
              Di dialog berbagi (Chrome/Edge desktop), pilih tab rapat lalu centang{' '}
              <strong className="font-medium text-ink">Bagikan audio tab</strong>. Video layar tidak
              direkam. Jika audio tab tidak tersedia, pilih Mikrofon dan pakai speaker.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {phase === 'idle' ? (
              <button
                type="button"
                onClick={() => void start()}
                className={cx(btnPrimary, 'min-h-11')}
              >
                Mulai mencatat
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stop()}
                disabled={phase !== 'recording'}
                className={cx(btnSecondary, 'min-h-11 border-danger/40 text-danger')}
              >
                {phase === 'starting'
                  ? 'Menyiapkan...'
                  : phase === 'stopping'
                    ? 'Menyelesaikan...'
                    : 'Stop & selesaikan'}
              </button>
            )}
            <div aria-live="polite" className="text-[13px] text-muted">
              {statusText}
              {active || phase === 'stopping' ? ` · ${formatTimer(elapsed)}` : ''}
            </div>
          </div>

          {notice ? (
            <p role="status" className="border-l-2 border-brand bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
              {notice}
            </p>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}
        </div>
      </Section>

      <Section className="mt-8">
        <SectionHead
          title="Transkrip langsung"
          hint="bisa diedit sebelum disimpan, minimal 40 karakter"
        />
        <form action={saveMeetingNotesAction} className="space-y-4 py-5">
          <input type="hidden" name="meetingId" value={meetingId} />
          <label className="block">
            <span className="sr-only">Transkrip rapat</span>
            <textarea
              name="transcript"
              required
              minLength={40}
              rows={12}
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="Transkrip muncul di sini saat kamu mulai mencatat. Kamu juga bisa mengetik atau mengedit manual."
              className="w-full rounded-md border border-line bg-surface px-3 py-3 font-mono text-[13px] leading-[1.8] transition-colors hover:border-ink/25"
            />
          </label>
          {interim ? (
            <p aria-live="polite" className="text-[13px] italic leading-relaxed text-muted">
              {interim}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="submit"
              disabled={busy || transcript.trim().length < 40}
              className={cx(btnPrimary, 'min-h-11')}
            >
              Simpan, rangkum & jalankan Louis
            </button>
            <p className="text-[13px] text-muted">
              {transcript.trim().length < 40
                ? `${transcript.trim().length}/40 karakter`
                : 'Ringkasan dibuat otomatis; usulan tugas menunggu review PM di Gerbang 1.'}
            </p>
          </div>
        </form>
      </Section>
    </div>
  );
}
