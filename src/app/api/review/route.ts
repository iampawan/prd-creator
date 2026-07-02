import { NextRequest, NextResponse } from 'next/server';
import { Type, GoogleGenAI } from '@google/genai';
import { RubricCriterion } from '../../../lib/rubric';
import { ReviewFinding } from '../../../lib/review';
import { getContextHeader } from '../_lib/datetime';

function isRubric(value: unknown): value is RubricCriterion[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((c) => {
      if (!c || typeof c !== 'object') return false;
      const r = c as Record<string, unknown>;
      return (
        typeof r.id === 'string' &&
        typeof r.label === 'string' &&
        typeof r.description === 'string' &&
        (r.defaultOwner === 'PM' || r.defaultOwner === 'ENG')
      );
    })
  );
}

function normalizeStatus(value: unknown): ReviewFinding['status'] {
  return value === 'present' || value === 'weak' || value === 'missing'
    ? value
    : 'missing';
}

function normalizeOwner(
  value: unknown,
  fallback: RubricCriterion['defaultOwner']
): ReviewFinding['owner'] {
  return value === 'PM' || value === 'ENG' ? value : fallback;
}

export async function POST(request: NextRequest) {
  try {
    const { prd, rubric, apiKey, model, context } =
      (await request.json()) as {
        prd?: unknown;
        rubric?: unknown;
        apiKey?: unknown;
        model?: unknown;
        context?: unknown;
      };

    if (!apiKey || typeof apiKey !== 'string') {
      return NextResponse.json(
        { error: 'API key is required.' },
        { status: 400 }
      );
    }

    if (typeof prd !== 'string' || !prd.trim()) {
      return NextResponse.json(
        { error: 'PRD content is required to run a readiness review.' },
        { status: 400 }
      );
    }

    if (!isRubric(rubric)) {
      return NextResponse.json(
        { error: 'A valid rubric is required.' },
        { status: 400 }
      );
    }

    const rubricText = rubric
      .map(
        (c) =>
          `- id: ${c.id}\n  criterion: ${c.label}\n  bar for "present": ${c.description}\n  typical owner: ${c.defaultOwner}\n  good example: ${c.goodExample}\n  bad example: ${c.badExample}`
      )
      .join('\n');

    const basePrompt = `You are a skeptical Senior Staff Engineer reviewing a Product Requirements Document (PRD) against your team's Definition of Ready, BEFORE it can be estimated or groomed. Your job is to protect engineering from ambiguous, incomplete requirements that cause mid-sprint back-and-forth.

Judge CONTENT QUALITY, not the mere presence of a heading. A section that exists but contains vague, placeholder, dummy, or hand-wavy text ("TBD", "to be decided", "handle errors gracefully", "improve the experience") must be scored "weak" or "missing" - never "present". Do not be generous; a real engineer could not build from vague text.

For EACH criterion below, return one finding with:
- status: "present" (clearly and specifically covered), "weak" (mentioned but vague/incomplete/placeholder), or "missing" (absent).
- owner: who must close the gap. Use "PM" when it is a genuine PRODUCT decision only a PM can make (what the product should do, business rules, priorities, copy intent, metrics). Use "ENG" when engineering can reasonably decide it with a standard/sensible default (implementation details, obvious validation rules, non-product technical choices). If status is "present", set owner to the typical owner.
- evidence: a short direct quote from the PRD that satisfies the criterion, or "Not addressed in the PRD." if absent.
- gap: what specifically is missing or too vague (empty string if status is "present").
- suggestion: if owner is "PM", the exact question the PM must answer. If owner is "ENG", the sensible default/standard engineering can adopt so this does NOT block hand-off.
- suggestedAnswer: a CONCRETE proposed answer for this gap that the author could accept or lightly edit - specific and realistic for this PRD, not a restatement of the question (empty string if status is "present"). Example for a missing metric: "Target: schedule completion rate >= 85%; event chapter_scheduled with {source, is_recurring}."

Return one finding per criterion, using the exact "id" values. Also return a one-sentence "summary" of overall readiness.

BE CONCISE - this keeps the response valid and fast. Hard limits per finding: evidence <= 30 words (a short quote or "Not addressed in the PRD."), and gap, suggestion, and suggestedAnswer each <= 2 sentences. NEVER echo or repeat the PRD text, and never repeat yourself.

EDGE-CASE LENSES: when judging edge cases and impacted flows, do not settle for generic advice ("handle errors"). Actively probe these lenses and, where the PRD is silent, treat it as a gap: concurrency / race conditions (two actions at once, stale reads); offline and flaky network (queue, retry, conflict); permission and auth failures; empty / first-run / maximum-limit states; back-compat across older app versions (this is a mobile product with users on old builds); data migration for existing records; localization and locale-specific values; and cross-platform parity (iOS vs Android vs Web behaving differently). For a serialized-audio/creator product, also consider impact on content creators (writers) and in-progress content (e.g. an item deleted or edited mid-flow).

=== DEFINITION OF READY (criteria) ===
${rubricText}
${
  typeof context === 'string' && context.trim()
    ? `\n=== ADDITIONAL CONTEXT SUPPLIED BY THE AUTHOR (old PRD, tickets, notes - use it to ground findings; do not score it) ===\n${context.trim()}\n`
    : ''
}
=== PRD UNDER REVIEW ===
${prd}`;

    const promptWithContext = getContextHeader() + basePrompt;

    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
      model: typeof model === 'string' && model ? model : 'gemini-flash-latest',
      contents: promptWithContext,
      config: {
        // Low temperature + a bounded output stop the model from rambling into a
        // huge, truncated (and therefore invalid) JSON response.
        temperature: 0.2,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterionId: { type: Type.STRING },
                  status: { type: Type.STRING },
                  owner: { type: Type.STRING },
                  evidence: { type: Type.STRING },
                  gap: { type: Type.STRING },
                  suggestion: { type: Type.STRING },
                  suggestedAnswer: { type: Type.STRING }
                },
                required: ['criterionId', 'status', 'owner']
              }
            }
          },
          required: ['findings', 'summary']
        }
      }
    });

    const jsonString = response.text?.trim();
    const finishReason = response.candidates?.[0]?.finishReason;
    if (!jsonString) {
      throw new Error('Gemini returned an empty response during the review.');
    }

    let parsed: { summary?: unknown; findings?: unknown };
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      if (finishReason === 'MAX_TOKENS') {
        throw new Error(
          'The review response was cut off because the PRD is very long. Trim it, or gate one section at a time, then retry.'
        );
      }
      throw new Error(
        'The AI returned a malformed review. Please run the readiness check again.'
      );
    }

    const ownerById = new Map(rubric.map((c) => [c.id, c.defaultOwner]));
    const rawFindings = Array.isArray(parsed.findings) ? parsed.findings : [];

    const findings: ReviewFinding[] = rawFindings
      .filter(
        (f): f is Record<string, unknown> =>
          !!f && typeof f === 'object' && ownerById.has((f as { criterionId?: string }).criterionId as string)
      )
      .map((f) => {
        const criterionId = f.criterionId as string;
        return {
          criterionId,
          status: normalizeStatus(f.status),
          owner: normalizeOwner(f.owner, ownerById.get(criterionId) ?? 'PM'),
          evidence: typeof f.evidence === 'string' ? f.evidence : '',
          gap: typeof f.gap === 'string' ? f.gap : '',
          suggestion: typeof f.suggestion === 'string' ? f.suggestion : '',
          suggestedAnswer:
            typeof f.suggestedAnswer === 'string' ? f.suggestedAnswer : ''
        };
      });

    return NextResponse.json({
      data: {
        findings,
        summary: typeof parsed.summary === 'string' ? parsed.summary : ''
      }
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unknown error occurred while reviewing the PRD.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
