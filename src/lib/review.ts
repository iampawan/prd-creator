/**
 * Shared types + scoring for the AI readiness review.
 * Used by the `/api/review` route (to shape output) and the UI (to render it).
 */

import {
  CriterionOwner,
  FindingStatus,
  RubricCriterion,
  statusValue
} from './rubric';

export interface ReviewFinding {
  /** Matches a RubricCriterion.id. */
  criterionId: string;
  status: FindingStatus;
  /** Who the reviewer decided owns closing this gap. */
  owner: CriterionOwner;
  /** A short quote from the PRD that satisfies the criterion, or a note that it is absent. */
  evidence: string;
  /** What is missing or weak (empty when status is 'present'). */
  gap: string;
  /**
   * For PM gaps: the specific question the PM must answer.
   * For ENG gaps: the sensible default/standard engineering can adopt so it does not block.
   */
  suggestion: string;
  /**
   * A concrete proposed answer for this gap, used to pre-fill the resolve-in-app
   * loop so the PM can accept/edit instead of writing from scratch.
   */
  suggestedAnswer?: string;
}

export interface ReviewResult {
  findings: ReviewFinding[];
  summary: string;
}

/** A criterion the PM has consciously waived, with the required justification. */
export type Waivers = Record<string, string>;

export interface ReadinessBreakdown {
  /** 0..1 weighted readiness, computed over non-waived criteria only. */
  score: number;
  /** PM-owned findings that are weak/missing - the true blockers to hand-off. */
  blockers: ReviewFinding[];
  /** ENG-owned findings that are weak/missing - non-blocking, defaults proposed. */
  engGaps: ReviewFinding[];
  /** Findings the PM waived with a reason - excluded from score and blockers. */
  waived: ReviewFinding[];
}

/**
 * Weighted readiness score. Missing criteria (no finding returned) count as 0,
 * so an incomplete review can never inflate the score. Waived criteria are
 * excluded from the denominator entirely (score reflects "of what applies") and
 * never appear as blockers - but they are surfaced separately so the waiver and
 * its reason stay visible and travel with the gate pass.
 */
export function computeReadiness(
  findings: ReviewFinding[],
  rubric: RubricCriterion[],
  waivers: Waivers = {}
): ReadinessBreakdown {
  const isWaived = (id: string) => Boolean(waivers[id]?.trim());
  const byId = new Map(findings.map((f) => [f.criterionId, f]));
  let earned = 0;
  let total = 0;

  for (const criterion of rubric) {
    if (isWaived(criterion.id)) continue;
    total += criterion.weight;
    const finding = byId.get(criterion.id);
    if (finding) earned += criterion.weight * statusValue(finding.status);
  }

  const score = total > 0 ? earned / total : 0;

  const rubricIds = new Set(rubric.map((c) => c.id));
  const relevant = findings.filter((f) => rubricIds.has(f.criterionId));
  const isGap = (f: ReviewFinding) => f.status !== 'present';

  return {
    score,
    blockers: relevant.filter(
      (f) => !isWaived(f.criterionId) && f.owner === 'PM' && isGap(f)
    ),
    engGaps: relevant.filter(
      (f) => !isWaived(f.criterionId) && f.owner === 'ENG' && isGap(f)
    ),
    waived: relevant.filter((f) => isWaived(f.criterionId) && isGap(f))
  };
}

export function scoreToPercent(score: number): number {
  return Math.round(score * 100);
}
