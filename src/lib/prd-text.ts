/**
 * Client-safe PRD text helpers shared by the UI and the (server-only) gate crypto.
 *
 * PRDs are usually authored in Confluence / Google Docs and pasted in, so the
 * text arrives with inconsistent line endings, trailing whitespace, and blank
 * runs. We normalize to a stable canonical form so that:
 *   - the gate hash is reproducible from the same content, and
 *   - the "frozen snapshot" the PM sees is exactly what gets gated.
 *
 * normalizePrd is idempotent: normalizing an already-normalized snapshot yields
 * the same string (so pasting the frozen snapshot back into /verify matches).
 */
export function normalizePrd(prd: string): string {
  return prd
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Short, human-eyeballable fingerprint derived from the full content hash. */
export function fingerprintFromHash(hash: string): string {
  return hash.slice(0, 12);
}

const cleanTitleLine = (s: string) =>
  s
    .replace(/^#{1,6}\s+/, '') // heading marks
    .replace(/^[-*+]\s+/, '') // list marks
    .replace(/^>\s+/, '') // blockquote
    .replace(/[*_`]/g, '') // emphasis / code ticks
    .replace(/\s+/g, ' ')
    .trim();

const isTableRow = (l: string) => l.startsWith('|') || /^[-|:\s]+$/.test(l);
const isBareLink = (l: string) => /^https?:\/\//i.test(l);

/**
 * Derive a human title from PRD markdown. Prefers a real `#` heading, and
 * skips markdown table rows and bare links (a common cause of garbage titles
 * when a PRD is pasted from Confluence/Docs and starts with a table).
 */
export function derivePrdTitle(md: string): string {
  const lines = (md || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const heading = lines.find(
    (l) => /^#{1,6}\s+/.test(l) && !isTableRow(l)
  );
  if (heading) {
    const t = cleanTitleLine(heading);
    if (t.length > 1) return t.slice(0, 80);
  }

  const firstGood = lines.find(
    (l) => !isTableRow(l) && !isBareLink(l) && cleanTitleLine(l).length > 1
  );
  if (firstGood) return cleanTitleLine(firstGood).slice(0, 80);

  return 'Untitled PRD';
}

/** Whether a stored/prop title is usable (non-empty and not a stray table row). */
export function isUsableTitle(name: string): boolean {
  const t = (name || '').trim();
  return t.length > 0 && !t.startsWith('|') && t.toUpperCase() !== 'PRD';
}
