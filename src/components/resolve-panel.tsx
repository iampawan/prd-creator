'use client';

import { useState } from 'react';
import { Wand2, HelpCircle, Ban } from 'lucide-react';
import { RubricCriterion, waiverExampleFor } from '@/lib/rubric';
import {
  ReviewFinding,
  ReviewResult,
  Waivers,
  computeReadiness
} from '@/lib/review';
import { Button } from './button';

interface ResolvePanelProps {
  prd: string;
  result: ReviewResult;
  rubric: RubricCriterion[];
  apiKey: string;
  model: string;
  /** Called with the rewritten PRD; parent should set it and re-run the review. */
  onResolved: (newPrd: string) => void;
  /** True while the parent is re-scoring, so we can disable the button. */
  isRechecking?: boolean;
  /** Waived criteria (id -> reason) - waived gaps drop off this list. */
  waivers: Waivers;
  /** Record a waiver with its required reason. */
  onWaive: (criterionId: string, reason: string) => void;
}

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

export function ResolvePanel({
  prd,
  result,
  rubric,
  apiKey,
  model,
  onResolved,
  isRechecking,
  waivers,
  onWaive
}: ResolvePanelProps) {
  const labelById = new Map(rubric.map((c) => [c.id, c.label]));
  const { blockers, engGaps } = computeReadiness(
    result.findings,
    rubric,
    waivers
  );
  const gaps: ReviewFinding[] = [...blockers, ...engGaps];

  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      gaps.map((g) => [g.criterionId, g.suggestedAnswer || ''])
    )
  );
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState('');
  const [waivingId, setWaivingId] = useState<string | null>(null);
  const [waiveReason, setWaiveReason] = useState('');

  if (gaps.length === 0) return null;

  const answeredCount = gaps.filter(
    (g) => (answers[g.criterionId] || '').trim().length > 0
  ).length;

  const handleApply = async () => {
    setIsApplying(true);
    setError('');
    try {
      const answered = gaps
        .filter((g) => (answers[g.criterionId] || '').trim().length > 0)
        .map((g) => ({
          label: labelById.get(g.criterionId) ?? g.criterionId,
          question: g.suggestion || g.gap,
          answer: answers[g.criterionId]
        }));
      const open = gaps
        .filter((g) => (answers[g.criterionId] || '').trim().length === 0)
        .map((g) => ({
          label: labelById.get(g.criterionId) ?? g.criterionId,
          question: g.suggestion || g.gap
        }));

      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prd,
          answers: answered,
          openItems: open,
          apiKey,
          model
        })
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Failed to apply answers');
      onResolved(json.data.prd as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply answers.');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="border-[4px] border-black bg-white p-6 shadow-[6px_6px_0px_#000]">
      <h3
        className="flex items-center gap-2 text-2xl font-black tracking-wide text-black uppercase"
        style={{ fontFamily: headingFont }}
      >
        <Wand2 className="h-7 w-7 text-[#E91E63]" />
        Close the gaps
      </h3>
      <p className="mt-2 font-medium text-gray-700">
        Answer these now - we&apos;ve pre-filled a suggested answer for each. Edit
        or accept, then re-check. Anything you leave blank is logged in the PRD as
        an <span className="font-bold">Open Question</span> instead of chased over
        Slack later.
      </p>

      <div className="mt-5 space-y-4">
        {gaps.map((g) => {
          const label = labelById.get(g.criterionId) ?? g.criterionId;
          return (
            <div
              key={g.criterionId}
              className="border-[3px] border-black p-4 shadow-[3px_3px_0px_#000]"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-black tracking-wide text-black uppercase">
                  {label}
                </h4>
                <span
                  className={`border-[2px] border-black px-2 py-0.5 text-xs font-bold uppercase ${
                    g.owner === 'PM'
                      ? 'bg-[#FFCDD2] text-black'
                      : 'bg-[#BBDEFB] text-black'
                  }`}
                >
                  {g.owner === 'PM' ? 'PM' : 'Eng default'}
                </span>
              </div>
              {g.suggestion && (
                <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-gray-700">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                  {g.suggestion}
                </p>
              )}
              <textarea
                value={answers[g.criterionId] ?? ''}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [g.criterionId]: e.target.value
                  }))
                }
                rows={2}
                placeholder="Leave blank to log this as an Open Question."
                className="mt-2 w-full border-[2px] border-black bg-white px-3 py-2 text-sm text-black focus:border-[#2196F3] focus:outline-none"
              />

              {/* Waive control */}
              {waivingId === g.criterionId ? (
                <div className="mt-2 border-[2px] border-black bg-[#FFF3E0] p-3">
                  <label className="block text-xs font-bold tracking-wide text-black uppercase">
                    Why can this be waived? (required, travels with the pass)
                  </label>
                  <textarea
                    value={waiveReason}
                    onChange={(e) => setWaiveReason(e.target.value)}
                    rows={2}
                    placeholder={waiverExampleFor(g.criterionId, label)}
                    className="mt-1 w-full border-[2px] border-black bg-white px-2 py-1 text-sm text-black focus:border-[#FF9800] focus:outline-none"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => {
                        if (!waiveReason.trim()) return;
                        onWaive(g.criterionId, waiveReason.trim());
                        setWaivingId(null);
                        setWaiveReason('');
                      }}
                      disabled={!waiveReason.trim()}
                      className="border-[2px] border-black bg-[#FF9800] px-3 py-1 text-xs font-bold text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Confirm waiver
                    </button>
                    <button
                      onClick={() => {
                        setWaivingId(null);
                        setWaiveReason('');
                      }}
                      className="border-[2px] border-black bg-white px-3 py-1 text-xs font-bold text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setWaivingId(g.criterionId);
                    setWaiveReason('');
                  }}
                  className="mt-2 flex items-center gap-1 text-xs font-bold text-gray-500 uppercase hover:text-[#FF9800]"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Can&apos;t provide - waive with a reason
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button
          variant="secondary"
          onClick={handleApply}
          isLoading={isApplying || isRechecking}
          loadingLabel={isApplying ? 'Updating PRD...' : 'Re-checking...'}
          className="px-6 py-3"
        >
          <span className="flex items-center gap-2">
            <Wand2 className="h-5 w-5" />
            Apply answers &amp; re-check
          </span>
        </Button>
        <span className="text-sm font-bold text-gray-600 uppercase">
          {answeredCount}/{gaps.length} answered
          {answeredCount < gaps.length &&
            ` • ${gaps.length - answeredCount} → open questions`}
        </span>
      </div>

      {error && (
        <p className="mt-4 border-[3px] border-black bg-[#F44336] p-3 font-bold text-white">
          {error}
        </p>
      )}
    </div>
  );
}
