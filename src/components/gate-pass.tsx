'use client';

import { useState } from 'react';
import { Copy, Check, ShieldCheck, Lock, Snowflake } from 'lucide-react';
import { RubricCriterion } from '@/lib/rubric';
import {
  ReviewResult,
  Waivers,
  computeReadiness,
  scoreToPercent
} from '@/lib/review';
import { normalizePrd } from '@/lib/prd-text';
import { Button } from './button';

interface GatePassProps {
  prd: string;
  title: string;
  rubric: RubricCriterion[];
  threshold: number;
  result: ReviewResult;
  waivers: Waivers;
  /** Where the canonical PRD lives (Confluence / Google Doc). */
  docUrl?: string;
  /** Notifies the parent when a pass is minted, so it can be persisted. */
  onSigned?: (info: {
    code: string;
    score: number;
    threshold: number;
    issuedAt: string;
    fingerprint: string;
    docUrl?: string;
    waivers: { label: string; reason: string }[];
    report: string;
    handoff: string;
  }) => void;
}

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

export function GatePass({
  prd,
  title,
  rubric,
  threshold,
  result,
  waivers,
  docUrl,
  onSigned
}: GatePassProps) {
  const { score, blockers, engGaps, waived } = computeReadiness(
    result.findings,
    rubric,
    waivers
  );
  const passed = score >= threshold;

  const [code, setCode] = useState('');
  const [issuedAt, setIssuedAt] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [isSigning, setIsSigning] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<
    'code' | 'report' | 'handoff' | null
  >(null);

  // The exact, canonical text that gets gated - frozen so paste/formatting
  // drift from Confluence/Docs can't change what "passed".
  const snapshot = normalizePrd(prd);

  const labelById = new Map(rubric.map((c) => [c.id, c.label]));
  const waiverPayload = waived.map((f) => ({
    label: labelById.get(f.criterionId) ?? f.criterionId,
    reason: waivers[f.criterionId] || ''
  }));
  // Builders take the fresh code/fingerprint so they can also be captured
  // synchronously at sign time (for persisting the pass to a saved draft).
  const buildReport = (c: string, fp: string) =>
    [
      `PRD GATE - ${title}`,
      `Readiness: ${scoreToPercent(score)}% (threshold ${scoreToPercent(
        threshold
      )}%) - PASS`,
      `Issued: ${issuedAt}`,
      `Source doc: ${docUrl?.trim() || '(not provided)'}`,
      `Content fingerprint: ${fp}`,
      engGaps.length
        ? `Engineering will handle with standard defaults: ${engGaps
            .map((f) => labelById.get(f.criterionId) ?? f.criterionId)
            .join(', ')}`
        : `No open engineering gaps.`,
      ...(waiverPayload.length
        ? [
            `Waived (with reason):`,
            ...waiverPayload.map((w) => `  - ${w.label}: ${w.reason}`)
          ]
        : []),
      ``,
      `--- FROZEN SNAPSHOT (exact text that was gated; dev: paste into /verify) ---`,
      snapshot,
      `--- END SNAPSHOT ---`,
      ``,
      `Gate code (paste with the snapshot at /verify):`,
      c
    ].join('\n');

  const buildHandoff = (c: string, fp: string) =>
    [
      `/contract pickup`,
      ``,
      `# PocketPRD hand-off: ${title}`,
      `Level 1 gate: PASS (${scoreToPercent(score)}% vs ${scoreToPercent(
        threshold
      )}% threshold)`,
      `Source doc: ${docUrl?.trim() || '(not provided)'}`,
      `Content fingerprint: ${fp}`,
      `Gate code: ${c}`,
      waiverPayload.length
        ? `Waived (with reason): ${waiverPayload
            .map((w) => `${w.label} (${w.reason})`)
            .join('; ')}`
        : `Waived: none`,
      ``,
      `Please run the Tier-2 code + design grounded review (edge cases, regressions, platform parity) against the PRD below.`,
      ``,
      `## PRD (frozen snapshot)`,
      snapshot
    ].join('\n');

  const report = code ? buildReport(code, fingerprint) : '';
  const handoff = code ? buildHandoff(code, fingerprint) : '';

  const handleSign = async () => {
    setIsSigning(true);
    setError('');
    try {
      const response = await fetch('/api/gate/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prd,
          rubric,
          score,
          threshold,
          title,
          waivers: waiverPayload,
          docUrl
        })
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Failed to sign gate pass');
      const fp = json.data.fingerprint || '';
      setCode(json.data.code);
      setIssuedAt(json.data.issuedAt);
      setFingerprint(fp);
      onSigned?.({
        code: json.data.code,
        score,
        threshold,
        issuedAt: json.data.issuedAt,
        fingerprint: fp,
        docUrl: docUrl?.trim() || undefined,
        waivers: waiverPayload,
        report: buildReport(json.data.code, fp),
        handoff: buildHandoff(json.data.code, fp)
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign gate pass.');
    } finally {
      setIsSigning(false);
    }
  };

  const copy = async (text: string, which: 'code' | 'report' | 'handoff') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  if (!passed) {
    return (
      <div className="border-[4px] border-black bg-[#FFF3E0] p-6 shadow-[6px_6px_0px_#000]">
        <h3 className="flex items-center gap-2 text-xl font-black tracking-wide text-black uppercase">
          <Lock className="h-6 w-6" />
          Gate pass locked
        </h3>
        <p className="mt-2 font-medium text-black">
          Readiness is {scoreToPercent(score)}%, below the{' '}
          {scoreToPercent(threshold)}% gate. Resolve the {blockers.length} PM
          blocker{blockers.length === 1 ? '' : 's'} above, re-run the check, and
          the pass will unlock.
        </p>
      </div>
    );
  }

  return (
    <div className="border-[4px] border-black bg-white p-6 shadow-[6px_6px_0px_#000]">
      <h3
        className="flex items-center gap-2 text-2xl font-black tracking-wide text-black uppercase"
        style={{ fontFamily: headingFont }}
      >
        <ShieldCheck className="h-7 w-7 text-[#4CAF50]" />
        Security clearance
      </h3>
      <p className="mt-2 font-medium text-gray-700">
        This PRD clears the gate. Mint a tamper-evident pass and share it with
        engineering - they verify it against the PRD before grooming.
      </p>

      {!code ? (
        <div className="mt-4">
          <Button
            variant="secondary"
            onClick={handleSign}
            isLoading={isSigning}
            loadingLabel="Signing..."
            className="px-6 py-3"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Get gate pass
            </span>
          </Button>
          {error && (
            <p className="mt-3 border-[3px] border-black bg-[#F44336] p-3 font-bold text-white">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-bold tracking-wide text-black uppercase">
              Gate code
            </label>
            <div className="flex gap-2">
              <code className="flex-1 overflow-x-auto border-[3px] border-black bg-[#F5F5F5] p-3 font-mono text-xs break-all">
                {code}
              </code>
              <Button
                variant="ghost"
                onClick={() => copy(code, 'code')}
                className="shrink-0 px-3"
              >
                {copied === 'code' ? (
                  <Check className="h-5 w-5 text-[#4CAF50]" />
                ) : (
                  <Copy className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>

          <div className="border-[3px] border-black bg-[#E3F2FD] p-3">
            <p className="flex items-center gap-2 text-sm font-bold tracking-wide text-black uppercase">
              <Snowflake className="h-4 w-4 text-[#2196F3]" />
              Frozen snapshot
              <span className="ml-auto border-[2px] border-black bg-white px-2 py-0.5 font-mono text-xs">
                fp: {fingerprint}
              </span>
            </p>
            <p className="mt-1 text-xs font-medium text-gray-700">
              This exact text is what passed - independent of Confluence/Docs
              formatting. It is bound to the gate code, so any later edit to the
              live doc is detectable at verify time.
            </p>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-bold text-[#2196F3] uppercase">
                View gated text
              </summary>
              <pre className="mt-2 max-h-60 overflow-auto border-[2px] border-black bg-white p-2 text-xs whitespace-pre-wrap">
                {snapshot}
              </pre>
            </details>
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold tracking-wide text-black uppercase">
              Shareable readiness report
            </label>
            <textarea
              readOnly
              value={report}
              rows={8}
              className="w-full border-[3px] border-black bg-white p-3 font-mono text-xs text-black shadow-[4px_4px_0px_#000]"
            />
            <Button
              variant="primary"
              onClick={() => copy(report, 'report')}
              className="mt-2 px-4 py-2"
            >
              <span className="flex items-center gap-2">
                {copied === 'report' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Copy report for Slack / Jira
              </span>
            </Button>
          </div>

          {/* Tier-2 hand-off */}
          <div className="border-[3px] border-black bg-[#F3E5F5] p-3">
            <label className="mb-1 block text-sm font-bold tracking-wide text-black uppercase">
              Hand-off for Claude Code / Manifest (Tier-2 deep pass)
            </label>
            <p className="mb-2 text-xs font-medium text-gray-700">
              For the code + design grounded review (edge cases, regressions,
              platform parity). Paste this into Claude Code - it starts with the
              <code className="mx-1 bg-white px-1">/contract pickup</code>
              command and carries the PRD, gate code, and waivers.
            </p>
            <textarea
              readOnly
              value={handoff}
              rows={6}
              className="w-full border-[3px] border-black bg-white p-3 font-mono text-xs text-black shadow-[4px_4px_0px_#000]"
            />
            <Button
              variant="ghost"
              onClick={() => copy(handoff, 'handoff')}
              className="mt-2 px-4 py-2"
            >
              <span className="flex items-center gap-2">
                {copied === 'handoff' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Copy hand-off bundle
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
