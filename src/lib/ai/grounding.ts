import type { Proposal } from './schemas';

/** Kutipan wajib benar-benar ada di transkrip. Ini penjaga anti-halusinasi. */
export function isGrounded(quote: string, transcript: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const q = norm(quote).replace(/^[^:]{1,25}:\s*/, '');
  return q.length >= 20 && norm(transcript).includes(q);
}

export function keepGrounded(proposals: Proposal[], transcript: string): {
  kept: Proposal[];
  rejected: Proposal[];
} {
  const kept: Proposal[] = [];
  const rejected: Proposal[] = [];
  const seen = new Set<string>();
  for (const p of proposals) {
    const key = p.title.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!isGrounded(p.quote, transcript) || seen.has(key)) {
      rejected.push(p);
      continue;
    }
    seen.add(key);
    kept.push(p);
  }
  return { kept, rejected };
}
