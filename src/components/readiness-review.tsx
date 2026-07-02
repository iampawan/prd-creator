'use client';

import { AlertTriangle, CheckCircle2, Wrench, Ban } from 'lucide-react';
import { RubricCriterion } from '@/lib/rubric';
import {
  ReviewFinding,
  ReviewResult,
  Waivers,
  computeReadiness,
  scoreToPercent
} from '@/lib/review';

interface ReadinessReviewProps {
  result: ReviewResult;
  rubric: RubricCriterion[];
  threshold: number;
  waivers?: Waivers;
  onUnwaive?: (criterionId: string) => void;
}

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

function FindingCard({
  finding,
  label,
  accent
}: {
  finding: ReviewFinding;
  label: string;
  accent: string;
}) {
  return (
    <div className="border-[3px] border-black bg-white p-4 shadow-[4px_4px_0px_#000]">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-base font-black tracking-wide text-black uppercase">
          {label}
        </h4>
        <span
          className={`border-[2px] border-black px-2 py-0.5 text-xs font-bold uppercase ${accent}`}
        >
          {finding.status}
        </span>
      </div>
      {finding.gap && (
        <p className="mt-2 text-sm font-medium text-gray-800">
          <span className="font-bold uppercase">Gap: </span>
          {finding.gap}
        </p>
      )}
      {finding.suggestion && (
        <p className="mt-2 border-l-[3px] border-black bg-[#F5F5F5] p-2 text-sm text-black">
          <span className="font-bold uppercase">
            {finding.owner === 'PM' ? 'PM must answer: ' : 'Proposed default: '}
          </span>
          {finding.suggestion}
        </p>
      )}
    </div>
  );
}

export function ReadinessReview({
  result,
  rubric,
  threshold,
  waivers = {},
  onUnwaive
}: ReadinessReviewProps) {
  const labelById = new Map(rubric.map((c) => [c.id, c.label]));
  const { score, blockers, engGaps, waived } = computeReadiness(
    result.findings,
    rubric,
    waivers
  );
  const percent = scoreToPercent(score);
  const passed = score >= threshold;
  const present = result.findings.filter(
    (f) => f.status === 'present' && !waivers[f.criterionId]?.trim()
  );

  return (
    <div className="space-y-6">
      {/* Score banner */}
      <div
        className={`border-[4px] border-black p-6 shadow-[6px_6px_0px_#000] ${
          passed ? 'bg-[#4CAF50]' : 'bg-[#F44336]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-widest text-white uppercase">
              Readiness
            </p>
            <p
              className="text-6xl font-black text-white"
              style={{ fontFamily: headingFont }}
            >
              {percent}%
            </p>
          </div>
          <div className="text-right">
            <p
              className="text-3xl font-black tracking-wide text-white uppercase"
              style={{ fontFamily: headingFont }}
            >
              {passed ? 'Clears the gate' : 'Not ready'}
            </p>
            <p className="text-sm font-medium text-white">
              Gate threshold: {scoreToPercent(threshold)}% •{' '}
              {blockers.length} PM blocker{blockers.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        {result.summary && (
          <p className="mt-4 border-t-[3px] border-black/40 pt-3 font-medium text-white">
            {result.summary}
          </p>
        )}
      </div>

      {/* PM blockers */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-xl font-black tracking-wide text-black uppercase">
          <AlertTriangle className="h-6 w-6 text-[#F44336]" />
          PM must answer ({blockers.length})
        </h3>
        {blockers.length === 0 ? (
          <p className="border-[3px] border-black bg-[#E8F5E9] p-4 font-medium text-black">
            No product blockers - nothing here needs a PM decision.
          </p>
        ) : (
          <div className="space-y-3">
            {blockers.map((f) => (
              <FindingCard
                key={f.criterionId}
                finding={f}
                label={labelById.get(f.criterionId) ?? f.criterionId}
                accent="bg-[#FFCDD2] text-black"
              />
            ))}
          </div>
        )}
      </section>

      {/* Eng gaps */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-xl font-black tracking-wide text-black uppercase">
          <Wrench className="h-6 w-6 text-[#2196F3]" />
          Engineering will decide ({engGaps.length})
        </h3>
        <p className="mb-3 text-sm font-medium text-gray-600">
          Non-blocking - engineering can proceed using the proposed defaults.
        </p>
        {engGaps.length === 0 ? (
          <p className="border-[3px] border-black bg-[#E3F2FD] p-4 font-medium text-black">
            No engineering-owned gaps.
          </p>
        ) : (
          <div className="space-y-3">
            {engGaps.map((f) => (
              <FindingCard
                key={f.criterionId}
                finding={f}
                label={labelById.get(f.criterionId) ?? f.criterionId}
                accent="bg-[#BBDEFB] text-black"
              />
            ))}
          </div>
        )}
      </section>

      {/* Covered */}
      {present.length > 0 && (
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-xl font-black tracking-wide text-black uppercase">
            <CheckCircle2 className="h-6 w-6 text-[#4CAF50]" />
            Covered ({present.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {present.map((f) => (
              <span
                key={f.criterionId}
                className="border-[2px] border-black bg-[#C8E6C9] px-3 py-1 text-sm font-bold text-black"
              >
                {labelById.get(f.criterionId) ?? f.criterionId}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Waived */}
      {waived.length > 0 && (
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-xl font-black tracking-wide text-black uppercase">
            <Ban className="h-6 w-6 text-[#FF9800]" />
            Waived ({waived.length})
          </h3>
          <p className="mb-3 text-sm font-medium text-gray-600">
            Excluded from the score with a reason. The reason travels with the
            gate pass, so the dev sees exactly what was skipped and why.
          </p>
          <div className="space-y-3">
            {waived.map((f) => (
              <div
                key={f.criterionId}
                className="border-[3px] border-black bg-[#FFF3E0] p-4 shadow-[4px_4px_0px_#000]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-black tracking-wide text-black uppercase">
                    {labelById.get(f.criterionId) ?? f.criterionId}
                  </h4>
                  {onUnwaive && (
                    <button
                      onClick={() => onUnwaive(f.criterionId)}
                      className="border-[2px] border-black bg-white px-2 py-0.5 text-xs font-bold text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px]"
                    >
                      Undo
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm text-black">
                  <span className="font-bold uppercase">Reason: </span>
                  {waivers[f.criterionId]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
