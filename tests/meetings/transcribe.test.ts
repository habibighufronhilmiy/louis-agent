import { describe, expect, it } from 'vitest';
import {
  buildAuthTokenBody,
  buildTranscribeSetup,
  TRANSCRIBE_LANGUAGE,
} from '@/features/meetings/transcribe';

describe('transcribe setup', () => {
  it('builds live transcription config with Indonesian, verbatim, and deduped vocabulary', () => {
    const setup = buildTranscribeSetup('gemini-transcribe-live-1', [
      'Rani',
      ' Budi ',
      'Rani',
      '',
    ]);
    expect(setup.model).toBe('models/gemini-transcribe-live-1');
    expect(setup.generationConfig.responseModalities).toEqual(['TEXT']);
    expect(setup.inputAudioTranscription.languageCodes).toEqual([TRANSCRIBE_LANGUAGE]);
    expect(setup.inputAudioTranscription.mode).toBe('VERBATIM');
    expect(setup.inputAudioTranscription.customVocabulary).toEqual(['Rani', 'Budi']);
  });

  it('omits custom vocabulary when empty and caps it at 1,000 terms', () => {
    const empty = buildTranscribeSetup('gemini-transcribe-live-1', ['', '  ']);
    expect('customVocabulary' in empty.inputAudioTranscription).toBe(false);

    const many = Array.from({ length: 1_200 }, (_, i) => `Nama${i}`);
    const setup = buildTranscribeSetup('gemini-transcribe-live-1', many);
    expect(setup.inputAudioTranscription.customVocabulary).toHaveLength(1_000);
  });

  it('creates a single-use token constrained to the same setup', () => {
    const now = Date.UTC(2027, 0, 3, 8, 0, 0);
    const body = buildAuthTokenBody('gemini-transcribe-live-1', ['Rani'], now);
    expect(body.uses).toBe(1);
    expect(body.newSessionExpireTime).toBe('2027-01-03T08:01:00.000Z');
    expect(body.expireTime).toBe('2027-01-03T08:15:00.000Z');
    expect(body.bidiGenerateContentSetup).toEqual(
      buildTranscribeSetup('gemini-transcribe-live-1', ['Rani'])
    );
  });
});
