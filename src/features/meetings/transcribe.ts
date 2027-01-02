export const TRANSCRIBE_LANGUAGE = 'id-ID';
export const TRANSCRIBE_WS_BASE =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

/** Konfigurasi sesi Gemini Transcribe Live; dipakai server (token) dan klien (setup WebSocket). */
export function buildTranscribeSetup(model: string, vocabulary: string[]) {
  const terms = Array.from(new Set(vocabulary.map((term) => term.trim()).filter(Boolean))).slice(
    0,
    1_000
  );
  return {
    model: `models/${model}`,
    generationConfig: { responseModalities: ['TEXT'] },
    inputAudioTranscription: {
      languageCodes: [TRANSCRIBE_LANGUAGE],
      mode: 'VERBATIM',
      ...(terms.length > 0 ? { customVocabulary: terms } : {}),
    },
  };
}

/** Token efemeral sekali pakai; rahasia API tetap di server. */
export function buildAuthTokenBody(model: string, vocabulary: string[], now = Date.now()) {
  return {
    uses: 1,
    expireTime: new Date(now + 15 * 60_000).toISOString(),
    newSessionExpireTime: new Date(now + 60_000).toISOString(),
    bidiGenerateContentSetup: buildTranscribeSetup(model, vocabulary),
  };
}
