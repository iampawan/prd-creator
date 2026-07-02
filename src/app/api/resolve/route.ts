import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { getContextHeader } from '../_lib/datetime';

interface Answer {
  label: string;
  question: string;
  answer: string;
}

interface OpenItem {
  label: string;
  question: string;
}

/**
 * The "resolve-in-app" step. Given the PRD plus the author's answers to specific
 * readiness gaps, fold each answer into the most appropriate section and append
 * any still-open gaps under an "Open Questions" block. Returns the full,
 * improved PRD as Markdown so it can be re-scored immediately.
 */
export async function POST(request: NextRequest) {
  try {
    const { prd, answers, openItems, apiKey, model } =
      (await request.json()) as {
        prd?: unknown;
        answers?: unknown;
        openItems?: unknown;
        apiKey?: unknown;
        model?: unknown;
      };

    if (!apiKey || typeof apiKey !== 'string') {
      return NextResponse.json(
        { error: 'API key is required.' },
        { status: 400 }
      );
    }

    if (typeof prd !== 'string' || !prd.trim()) {
      return NextResponse.json(
        { error: 'PRD content is required.' },
        { status: 400 }
      );
    }

    const answerList: Answer[] = Array.isArray(answers)
      ? (answers as unknown[])
          .filter(
            (a): a is Record<string, unknown> => !!a && typeof a === 'object'
          )
          .map((a) => ({
            label: typeof a.label === 'string' ? a.label : '',
            question: typeof a.question === 'string' ? a.question : '',
            answer: typeof a.answer === 'string' ? a.answer.trim() : ''
          }))
          .filter((a) => a.answer.length > 0)
      : [];

    const openList: OpenItem[] = Array.isArray(openItems)
      ? (openItems as unknown[])
          .filter(
            (a): a is Record<string, unknown> => !!a && typeof a === 'object'
          )
          .map((a) => ({
            label: typeof a.label === 'string' ? a.label : '',
            question: typeof a.question === 'string' ? a.question : ''
          }))
          .filter((a) => a.label || a.question)
      : [];

    if (answerList.length === 0 && openList.length === 0) {
      return NextResponse.json(
        { error: 'Provide at least one answer or open item to apply.' },
        { status: 400 }
      );
    }

    const answersText = answerList
      .map(
        (a, i) =>
          `${i + 1}. [${a.label}] Gap/question: ${a.question}\n   Author's answer: ${a.answer}`
      )
      .join('\n');

    const openText = openList
      .map((a, i) => `${i + 1}. [${a.label}] ${a.question}`)
      .join('\n');

    const basePrompt = `You are editing an existing Product Requirements Document. The author has answered specific readiness gaps. Integrate each answer into the MOST appropriate existing section, or add a concise new section/subsection if none fits. Rewrite minimally - preserve the document's existing structure, headings, tone, and everything already correct. Do NOT invent facts beyond what the answers state; tighten and incorporate only.

Then, if any items are listed as still open below, add (or update) a final section titled "## Open Questions" that lists them as a checklist so they are captured in the document rather than lost. If there are no open items, do not add that section.

Return ONLY the full, updated PRD in clean Markdown - no preamble, no explanation, no code fences.

=== CURRENT PRD ===
${prd}

=== ANSWERED GAPS (integrate these) ===
${answersText || '(none)'}

=== STILL-OPEN ITEMS (list under "Open Questions") ===
${openText || '(none)'}`;

    const promptWithContext = getContextHeader() + basePrompt;

    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
      model: typeof model === 'string' && model ? model : 'gemini-flash-latest',
      contents: promptWithContext
    });

    const improved = response.text?.trim();
    if (!improved) {
      throw new Error('Gemini returned an empty response while updating the PRD.');
    }

    return NextResponse.json({ data: { prd: improved } });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unknown error occurred while applying answers.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
