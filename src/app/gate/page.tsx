'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, ScanSearch } from 'lucide-react';
import { loadRubric, getGateThreshold, RubricCriterion } from '@/lib/rubric';
import { derivePrdTitle } from '@/lib/prd-text';
import { ReviewResult, computeReadiness, scoreToPercent } from '@/lib/review';
import { DEFAULT_PRD_INPUT } from '@/lib/prd';
import { saveDraft } from '@/lib/drafts';
import { ReadinessReview } from '@/components/readiness-review';
import { ReviewingStatus } from '@/components/reviewing-status';
import { ResolvePanel } from '@/components/resolve-panel';
import { GatePass } from '@/components/gate-pass';
import { Button } from '@/components/button';

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

const PREFILL_KEY = 'prd_gate_prefill';

const deriveTitle = derivePrdTitle;

export default function GatePage() {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-flash-latest');
  const [prd, setPrd] = useState('');
  const [rubric, setRubric] = useState<RubricCriterion[]>([]);
  const threshold = getGateThreshold();
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState('');
  const [waivers, setWaivers] = useState<Record<string, string>>({});
  const [docUrl, setDocUrl] = useState('');
  const [context, setContext] = useState('');
  const [gateInfo, setGateInfo] = useState<{
    code: string;
    score: number;
    threshold: number;
    issuedAt: string;
    fingerprint: string;
    docUrl?: string;
    waivers: { label: string; reason: string }[];
    report: string;
    handoff: string;
  } | null>(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setApiKey(localStorage.getItem('gemini_api_key') || '');
    setModel(localStorage.getItem('gemini_model') || 'gemini-flash-latest');
    setRubric(loadRubric());
    const prefill = localStorage.getItem(PREFILL_KEY);
    if (prefill) {
      setPrd(prefill);
      localStorage.removeItem(PREFILL_KEY);
    }
  }, []);

  const handleReview = async (prdArg?: string) => {
    const target = prdArg ?? prd;
    if (!target.trim()) return;
    setIsReviewing(true);
    setError('');
    setResult(null);
    setGateInfo(null);
    setSavedMsg('');
    // Never hang forever: abort after 2 minutes and surface a clear error.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000);
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prd: target, rubric, apiKey, model, context }),
        signal: controller.signal
      });
      const text = await response.text();
      let json: { data?: ReviewResult; error?: string };
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(
          `Unexpected response (${response.status}). If you are in the installed app, fully close and reopen it to update, then retry.`
        );
      }
      if (!response.ok) throw new Error(json.error || 'Review failed');
      setResult(json.data as ReviewResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(
          'The review timed out after 2 minutes with no response. Try again, or shorten the PRD.'
        );
      } else {
        setError(err instanceof Error ? err.message : 'Review failed.');
      }
    } finally {
      clearTimeout(timeout);
      setIsReviewing(false);
    }
  };

  const handleResolved = (newPrd: string) => {
    setPrd(newPrd);
    handleReview(newPrd);
  };

  const waive = (criterionId: string, reason: string) =>
    setWaivers((prev) => ({ ...prev, [criterionId]: reason }));

  const unwaive = (criterionId: string) =>
    setWaivers((prev) => {
      const next = { ...prev };
      delete next[criterionId];
      return next;
    });

  const handleSaveDraft = async () => {
    if (!result) return;
    const { score } = computeReadiness(result.findings, rubric, waivers);
    const now = new Date().toISOString();
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    const draft = {
      id,
      title: deriveTitle(prd),
      createdAt: now,
      model,
      inputs: { ...DEFAULT_PRD_INPUT, productName: deriveTitle(prd) },
      markdown: prd,
      review: { score, reviewedAt: now },
      ...(gateInfo ? { gate: gateInfo } : {})
    };
    await saveDraft(draft);
    setSavedMsg(
      gateInfo
        ? 'Saved to drafts with review + gate pass.'
        : 'Saved to drafts with the review result.'
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      {/* Top bar */}
      <header className="border-b-[4px] border-black bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 border-[3px] border-black bg-white px-3 py-2 text-sm font-bold uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <h1
            className="flex items-center gap-2 text-2xl font-black tracking-wide text-black uppercase"
            style={{ fontFamily: headingFont }}
          >
            <ShieldCheck className="h-7 w-7 text-[#4CAF50]" />
            PRD Gate
          </h1>
          <Link
            href="/verify"
            className="border-[3px] border-black bg-[#2196F3] px-3 py-2 text-sm font-bold text-white uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
          >
            Dev: Verify
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl px-4 py-8">
        <p className="mb-6 text-lg font-medium text-gray-700">
          Paste a PRD (from anywhere - this app, Jira, Notion, a doc) and run it
          through the Definition-of-Ready check before it reaches engineering.
          The reviewer scores <span className="font-bold">content quality</span>,
          not just filled-in headings - vague or placeholder text won&apos;t pass.
        </p>

        {!apiKey && (
          <div className="mb-6 border-[3px] border-black bg-[#FFEB3B] p-4 font-medium shadow-[4px_4px_0px_#000]">
            No Gemini API key found. Add it on the{' '}
            <Link href="/" className="font-bold underline">
              home page settings
            </Link>{' '}
            first - it&apos;s stored only in your browser.
          </div>
        )}

        {/* Input */}
        <div className="border-[4px] border-black bg-white p-6 shadow-[6px_6px_0px_#000]">
          <label className="mb-2 block text-sm font-bold tracking-wide text-black uppercase">
            PRD content
          </label>
          <textarea
            value={prd}
            onChange={(e) => setPrd(e.target.value)}
            rows={14}
            placeholder="# Feature name&#10;&#10;## Problem&#10;...&#10;&#10;## Proposed solution&#10;..."
            className="w-full border-[3px] border-black bg-white p-3 font-mono text-sm text-black shadow-[4px_4px_0px_#000] focus:border-[#2196F3] focus:shadow-[4px_4px_0px_#2196F3] focus:outline-none"
          />

          <label className="mt-4 block text-sm font-bold tracking-wide text-black uppercase">
            Source doc link (optional)
          </label>
          <input
            type="url"
            value={docUrl}
            onChange={(e) => setDocUrl(e.target.value)}
            placeholder="https://confluence... or https://docs.google.com/... (where the canonical PRD lives)"
            className="mt-1 w-full border-[3px] border-black bg-white p-3 text-sm text-black shadow-[4px_4px_0px_#000] focus:border-[#2196F3] focus:shadow-[4px_4px_0px_#2196F3] focus:outline-none"
          />
          <p className="mt-1 text-xs font-medium text-gray-600">
            The gate freezes a snapshot of what you paste and records this link,
            so dev can compare it against the live doc.
          </p>

          <label className="mt-4 block text-sm font-bold tracking-wide text-black uppercase">
            Extra context (optional)
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            rows={3}
            placeholder="Paste anything the reviewer should know: the previous PRD, a Jira ticket, past incident notes, related decisions. It grounds the review but is not scored."
            className="mt-1 w-full border-[3px] border-black bg-white p-3 text-sm text-black shadow-[4px_4px_0px_#000] focus:border-[#2196F3] focus:shadow-[4px_4px_0px_#2196F3] focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm font-bold tracking-wide text-black uppercase">
              Gate bar (set by engineering)
              <span className="border-[2px] border-black bg-[#FFEB3B] px-2 py-0.5">
                {scoreToPercent(threshold)}%
              </span>
            </span>

            <Button
              variant="secondary"
              onClick={() => handleReview()}
              isLoading={isReviewing}
              loadingLabel="Reviewing..."
              disabled={!prd.trim() || !apiKey}
              className="px-6 py-3"
            >
              <span className="flex items-center gap-2">
                <ScanSearch className="h-5 w-5" />
                Run readiness check
              </span>
            </Button>
          </div>

          {error && (
            <p className="mt-4 border-[3px] border-black bg-[#F44336] p-3 font-bold text-white">
              {error}
            </p>
          )}
        </div>

        {/* Reviewing status */}
        {isReviewing && <ReviewingStatus />}

        {/* Results */}
        {result && (
          <div className="mt-8 space-y-8">
            <ReadinessReview
              result={result}
              rubric={rubric}
              threshold={threshold}
              waivers={waivers}
              onUnwaive={unwaive}
            />
            <ResolvePanel
              prd={prd}
              result={result}
              rubric={rubric}
              apiKey={apiKey}
              model={model}
              onResolved={handleResolved}
              isRechecking={isReviewing}
              waivers={waivers}
              onWaive={waive}
            />
            <GatePass
              prd={prd}
              title={deriveTitle(prd)}
              rubric={rubric}
              threshold={threshold}
              result={result}
              waivers={waivers}
              docUrl={docUrl}
              onSigned={setGateInfo}
            />

            {/* Save result */}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="ghost"
                onClick={handleSaveDraft}
                className="px-5 py-2"
              >
                Save result to drafts
              </Button>
              {savedMsg && (
                <span className="text-sm font-bold text-[#2E7D32] uppercase">
                  {savedMsg}
                </span>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
