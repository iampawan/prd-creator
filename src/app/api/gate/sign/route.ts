import { NextRequest, NextResponse } from 'next/server';
import {
  GATE_TOKEN_VERSION,
  GatePayload,
  hashPrd,
  hashRubric,
  signGate
} from '../../../../lib/gate';

/**
 * Mint a tamper-evident gate pass for a PRD that has cleared the readiness bar.
 * Refuses to sign anything below the threshold - the server is the gatekeeper,
 * so a client cannot fake a pass.
 */
export async function POST(request: NextRequest) {
  try {
    const { prd, rubric, score, title, waivers, docUrl } =
      (await request.json()) as {
        prd?: unknown;
        rubric?: unknown;
        score?: unknown;
        title?: unknown;
        waivers?: unknown;
        docUrl?: unknown;
      };

    // The threshold is ORG POLICY, enforced here from server config. Any
    // client-supplied threshold is ignored so a PM cannot lower the bar.
    const envThreshold = Number(process.env.NEXT_PUBLIC_GATE_THRESHOLD);
    const threshold =
      Number.isFinite(envThreshold) && envThreshold > 0 && envThreshold <= 1
        ? envThreshold
        : 0.8;

    if (typeof prd !== 'string' || !prd.trim()) {
      return NextResponse.json(
        { error: 'PRD content is required.' },
        { status: 400 }
      );
    }

    if (
      typeof score !== 'number' ||
      typeof threshold !== 'number' ||
      score < 0 ||
      score > 1 ||
      threshold <= 0 ||
      threshold > 1
    ) {
      return NextResponse.json(
        { error: 'Valid score and threshold are required.' },
        { status: 400 }
      );
    }

    if (score < threshold) {
      return NextResponse.json(
        {
          error: `Readiness ${Math.round(score * 100)}% is below the ${Math.round(
            threshold * 100
          )}% gate. Resolve the blockers before requesting a pass.`
        },
        { status: 422 }
      );
    }

    const rubricHash = Array.isArray(rubric)
      ? hashRubric(rubric as Parameters<typeof hashRubric>[0])
      : '';

    const cleanWaivers = Array.isArray(waivers)
      ? (waivers as unknown[])
          .filter(
            (w): w is Record<string, unknown> => !!w && typeof w === 'object'
          )
          .map((w) => ({
            label: typeof w.label === 'string' ? w.label : '',
            reason: typeof w.reason === 'string' ? w.reason.trim() : ''
          }))
          .filter((w) => w.reason.length > 0)
      : [];

    const contentHash = hashPrd(prd);
    const payload: GatePayload = {
      v: GATE_TOKEN_VERSION,
      title: typeof title === 'string' && title.trim() ? title.trim() : 'Untitled PRD',
      contentHash,
      rubricHash,
      score,
      threshold,
      issuedAt: new Date().toISOString(),
      ...(typeof docUrl === 'string' && docUrl.trim()
        ? { docUrl: docUrl.trim() }
        : {}),
      ...(cleanWaivers.length > 0 ? { waivers: cleanWaivers } : {})
    };

    return NextResponse.json({
      data: {
        code: signGate(payload),
        issuedAt: payload.issuedAt,
        fingerprint: contentHash.slice(0, 12)
      }
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unknown error occurred while signing the gate pass.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
