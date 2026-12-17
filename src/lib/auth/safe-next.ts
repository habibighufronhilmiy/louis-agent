/** Hanya izinkan redirect internal, cegah open redirect lewat ?next=//evil.com. */
export function safeNext(value: string | null | undefined): string {
  if (!value) return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  return value;
}
