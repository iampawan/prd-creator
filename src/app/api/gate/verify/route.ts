import { NextRequest, NextResponse } from 'next/server';
import { verifyGate, hashRubric } from '../../../../lib/gate';
import { DEFAULT_RUBRIC } from '../../../../lib/rubric';

// Hash of the canonical Definition of Ready. If a pass was gated against a
// different hash, the PM had edited the checklist - surface that to the dev.
const CANONICAL_RUBRIC_HASH = hashRubric(DEFAULT_RUBRIC);

/**
 * Dev-side checkpoint: verify a gate pass against the PRD actually received.
 * Returns PASS / FAIL / TAMPERED / EXPIRED plus the score snapshot.
 */
export async function POST(request: NextRequest) {
  try {
    const { code, prd } = (await request.json()) as {
      code?: unknown;
      prd?: unknown;
    };

    if (typeof code !== 'string' || !code.trim()) {
      return NextResponse.json(
        { error: 'A gate pass code is required.' },
        { status: 400 }
      );
    }

    if (typeof prd !== 'string' || !prd.trim()) {
      return NextResponse.json(
        { error: 'Paste the PRD you received so it can be checked against the code.' },
        { status: 400 }
      );
    }

    const { status, payload } = verifyGate(code, prd);

    return NextResponse.json({
      data: {
        status,
        // Only surface the score snapshot when the signature was authentic.
        snapshot: payload
          ? {
              title: payload.title,
              score: payload.score,
              threshold: payload.threshold,
              issuedAt: payload.issuedAt,
              docUrl: payload.docUrl ?? '',
              fingerprint: payload.contentHash.slice(0, 12),
              waivers: payload.waivers ?? [],
              // Whether the checklist was recorded, and whether it matches the
              // standard Definition of Ready.
              rubricRecorded: Boolean(payload.rubricHash),
              rubricModified: Boolean(
                payload.rubricHash &&
                  payload.rubricHash !== CANONICAL_RUBRIC_HASH
              )
            }
          : null
      }
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unknown error occurred while verifying the gate pass.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
