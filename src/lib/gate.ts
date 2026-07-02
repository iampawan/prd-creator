/**
 * Server-only helpers for minting and verifying the tamper-evident "gate pass".
 *
 * The pass is an HMAC-signed token bound to a hash of the PRD content. This gives
 * two properties the app's client-side architecture otherwise can't:
 *   1. Unforgeable - a PM cannot hand-craft a "PASSED" flag; only the server
 *      (which holds GATE_SIGNING_SECRET) can produce a valid signature.
 *   2. Content-bound - the token carries a hash of the exact PRD that passed, so
 *      swapping in a different/worse PRD after getting a pass is detectable.
 *
 * Import only from server code (API routes) - it uses node:crypto.
 */

import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { normalizePrd } from './prd-text';

export { normalizePrd };

export const GATE_TOKEN_VERSION = 1;

export interface GatePayload {
  v: number;
  /** Human-readable PRD title, for display on the dev side. */
  title: string;
  /** SHA-256 of the normalized PRD content. */
  contentHash: string;
  /** SHA-256 of the rubric the PRD was judged against (informational). */
  rubricHash: string;
  /** 0..1 readiness score at issue time. */
  score: number;
  /** 0..1 threshold that was in force. */
  threshold: number;
  /** ISO timestamp of issue. */
  issuedAt: string;
  /**
   * Where the canonical PRD lives (Confluence / Google Doc link). Signed in so
   * the source of truth travels with the pass and can be compared against.
   */
  docUrl?: string;
  /**
   * Criteria the PM consciously waived, with reasons. Signed into the token so
   * the waivers are tamper-evident and visible to the dev at verify time.
   */
  waivers?: { label: string; reason: string }[];
}

export type VerifyStatus = 'PASS' | 'FAIL' | 'TAMPERED' | 'EXPIRED';

const FALLBACK_SECRET = 'prd-gate-dev-secret-change-me';

function getSecret(): string {
  const secret = process.env.GATE_SIGNING_SECRET;
  if (!secret) {
    // Local/dev convenience: work with zero config but make the risk obvious.
    console.warn(
      '[gate] GATE_SIGNING_SECRET is not set - using an insecure fallback. ' +
        'Set GATE_SIGNING_SECRET in production so gate passes are unforgeable.'
    );
    return FALLBACK_SECRET;
  }
  return secret;
}

/** Default lifetime of a gate pass before it must be re-earned. */
function getMaxAgeMs(): number {
  const days = Number(process.env.GATE_MAX_AGE_DAYS);
  const effectiveDays = Number.isFinite(days) && days > 0 ? days : 14;
  return effectiveDays * 24 * 60 * 60 * 1000;
}

export function sha256(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

export function hashPrd(prd: string): string {
  return sha256(normalizePrd(prd));
}

/** Stable hash of a rubric - independent of key order and cosmetic fields. */
export function hashRubric(
  rubric: Array<{ id: string; description: string; weight?: number; defaultOwner: string }>
): string {
  const canonical = rubric
    .map((c) => `${c.id}|${c.weight ?? 1}|${c.defaultOwner}|${c.description}`)
    .sort()
    .join('\n');
  return sha256(canonical);
}

function b64url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function sign(data: string): string {
  return createHmac('sha256', getSecret()).update(data).digest('base64url');
}

/** Produce a signed gate pass code from a payload. */
export function signGate(payload: GatePayload): string {
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

/**
 * Verify a gate code against the PRD the dev actually received.
 * Returns a status and (when the signature is valid) the decoded payload.
 */
export function verifyGate(
  code: string,
  prd: string
): { status: VerifyStatus; payload: GatePayload | null } {
  const parts = code.trim().split('.');
  if (parts.length !== 2) return { status: 'FAIL', payload: null };

  const [body, signature] = parts;

  // Constant-time signature check.
  const expected = sign(body);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { status: 'FAIL', payload: null };
  }

  let payload: GatePayload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { status: 'FAIL', payload: null };
  }

  // Signature is authentic from here on - remaining checks are semantic.
  if (hashPrd(prd) !== payload.contentHash) {
    return { status: 'TAMPERED', payload };
  }

  const issued = Date.parse(payload.issuedAt);
  if (Number.isFinite(issued) && Date.now() - issued > getMaxAgeMs()) {
    return { status: 'EXPIRED', payload };
  }

  if (payload.score < payload.threshold) {
    return { status: 'FAIL', payload };
  }

  return { status: 'PASS', payload };
}
