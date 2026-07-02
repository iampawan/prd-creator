/**
 * Definition-of-Ready rubric.
 *
 * This is the heart of the "PRD gate". A PRD is scored against these criteria by
 * the AI reviewer (see `/api/review`). The criteria are intentionally
 * config-driven: the org's Definition of Ready is still being negotiated, so the
 * default set below can be edited and persisted per-browser (localStorage),
 * mirroring how the Gemini API key is stored.
 */

export type CriterionOwner = 'PM' | 'ENG';
export type FindingStatus = 'present' | 'weak' | 'missing';

export interface RubricCriterion {
  /** Stable machine id, referenced by review findings. */
  id: string;
  /** Short human label. */
  label: string;
  /** What "good" looks like - fed to the reviewer as the acceptance bar. */
  description: string;
  /** Relative weight in the readiness score. Higher = more important. */
  weight: number;
  /**
   * Who typically owns filling this gap. `PM` gaps are true blockers (product
   * decisions). `ENG` gaps are things engineering can decide with a sensible
   * standard/default, so they should not block a hand-off.
   */
  defaultOwner: CriterionOwner;
  goodExample: string;
  badExample: string;
}

/**
 * Seeded from the eng-org Slack thread (Jayesh's list + the wider discussion)
 * and the installed Manifest critic suite (edge-cases, comms-completeness,
 * platform-parity, instrumentation, regression, minimality).
 */
export const DEFAULT_RUBRIC: RubricCriterion[] = [
  {
    id: 'problem-goal',
    label: 'Problem & goal',
    description:
      'A concrete problem statement and the measurable goal of the change. Explains WHY now, not just WHAT to build.',
    weight: 2,
    defaultOwner: 'PM',
    goodExample:
      'Writers abandon the chapter-scheduling flow (32% drop-off at step 2) because they cannot see conflicts. Goal: cut drop-off to <15%.',
    badExample: 'Improve the scheduling experience.'
  },
  {
    id: 'existing-behavior',
    label: 'Existing / old behavior',
    description:
      'How the feature behaves today, including relevant behavior across recent app versions (roughly the last ~10). Without this, engineering cannot reason about regressions.',
    weight: 2,
    defaultOwner: 'PM',
    goodExample:
      'Today scheduling is single-date only; v6.2+ added recurring drafts. Old clients (<v6.0) must keep seeing the single-date UI.',
    badExample: 'Currently users can schedule chapters.'
  },
  {
    id: 'design',
    label: 'Design / mockups',
    description:
      'Linked, up-to-date design for every new or changed screen and state. Not "design TBD" or a stale screenshot.',
    weight: 2,
    defaultOwner: 'PM',
    goodExample:
      'Figma link with frames for default, empty, loading, error, and success states of the new panel.',
    badExample: 'Design will be shared later.'
  },
  {
    id: 'impacted-flows',
    label: 'Impacted flows & surfaces',
    description:
      'Which existing flows, screens, or systems this change touches or could break. The blast radius.',
    weight: 1,
    defaultOwner: 'ENG',
    goodExample:
      'Affects the editor, the publish queue, and push notifications; no change to payments.',
    badExample: 'Just a small change to the editor.'
  },
  {
    id: 'edge-cases',
    label: 'Edge cases & failure modes',
    description:
      'Non-happy-path behavior: concurrency, empty inputs, offline, permission failures, partial data.',
    weight: 1,
    defaultOwner: 'ENG',
    goodExample:
      'If a scheduled slot is taken between load and submit, show a conflict and re-fetch. Offline = queue and retry.',
    badExample: 'Handle errors gracefully.'
  },
  {
    id: 'ui-states',
    label: 'Empty / loading / error states',
    description:
      'Defined behavior AND user-facing copy for empty, loading, and error states of each affected surface.',
    weight: 1,
    defaultOwner: 'ENG',
    goodExample:
      'Empty: "No chapters scheduled yet." Error toast copy specified. Loading: skeleton rows.',
    badExample: 'Show a spinner while loading.'
  },
  {
    id: 'localized-copy',
    label: 'Localized values & copy',
    description:
      'Final user-facing strings and any locale-specific values (currency, date formats, RTL) are specified, not placeholder.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample:
      'All strings finalized and added to the l10n sheet; dates shown in user locale.',
    badExample: 'Copy is placeholder for now.'
  },
  {
    id: 'writer-impact',
    label: 'Impact on writers / creators',
    description:
      'Explicit impact on content creators (writers) - their workflow, existing content, migration, and communication.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample:
      'Existing scheduled chapters auto-migrate; writers get an in-app notice; no action required from them.',
    badExample: 'Writers will use the new flow.'
  },
  {
    id: 'success-metrics',
    label: 'Success metrics & analytics',
    description:
      'Measurable success metric(s) AND the specific analytics event(s) that will be fired to measure them.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample:
      'Metric: schedule completion rate. Event: chapter_scheduled fired on success with {source, is_recurring}.',
    badExample: 'We will track engagement.'
  },
  {
    id: 'out-of-scope',
    label: 'Out of scope',
    description:
      'Explicitly what is NOT included, to prevent scope creep and manage expectations.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample:
      'Out of scope: bulk rescheduling, web parity, and calendar sync - tracked separately.',
    badExample: '(no out-of-scope section)'
  },
  {
    id: 'platform-parity',
    label: 'Platform scope',
    description:
      'Which platforms are in scope (iOS, Android, Web) and any intentional differences between them.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample: 'Android + iOS this release; Web is a fast-follow, not in scope.',
    badExample: 'Ship it on mobile.'
  },
  {
    id: 'dependencies',
    label: 'Dependencies & constraints',
    description:
      'External/API/team dependencies, feature flags, and known technical constraints or deadlines.',
    weight: 1,
    defaultOwner: 'ENG',
    goodExample:
      'Depends on scheduling-service v2 (owned by Platform, ready). Behind flag chapter_reschedule_v2.',
    badExample: 'No dependencies.'
  },
  {
    id: 'acceptance-criteria',
    label: 'Acceptance criteria',
    description:
      'Testable, unambiguous acceptance criteria an engineer can verify against.',
    weight: 1,
    defaultOwner: 'PM',
    goodExample:
      'Given a taken slot, when I submit, then I see a conflict error and the slot list refreshes.',
    badExample: 'It should work well.'
  }
];

/**
 * Per-criterion example waiver reasons. Shown as the placeholder in the waive
 * box so the prompt fits the specific criterion being skipped, instead of a
 * one-size-fits-all hint. Custom criteria fall back to a generic prompt.
 */
export const WAIVER_EXAMPLES: Record<string, string> = {
  'problem-goal':
    'e.g. Internal tooling tweak; success is qualitative, no target metric.',
  'existing-behavior': 'e.g. Greenfield feature - no prior behavior exists.',
  design: 'e.g. Backend-only change, no UI surface.',
  'impacted-flows':
    'e.g. Isolated new module; it touches no existing flows.',
  'edge-cases':
    'e.g. Single-user admin action - no concurrency or offline path.',
  'ui-states': 'e.g. API-only change; there is no new UI to state.',
  'localized-copy':
    'e.g. No new user-facing strings; reuses existing localized copy.',
  'writer-impact': 'e.g. Reader-side only; writers/creators are unaffected.',
  'success-metrics':
    'e.g. Tech-debt/compliance task; tracked by completion, not a metric.',
  'out-of-scope': 'e.g. One-line change; there is nothing to exclude.',
  'platform-parity': 'e.g. Backend-only; no client platform involved.',
  dependencies: 'e.g. Self-contained; no external or team dependencies.',
  'acceptance-criteria': 'e.g. Fully covered by the existing regression suite.'
};

export function waiverExampleFor(id: string, label: string): string {
  return (
    WAIVER_EXAMPLES[id] ||
    `Why is "${label}" not applicable to this PRD?`
  );
}

/** Bump when DEFAULT_RUBRIC changes so callers can detect a stale override. */
export const DEFAULT_RUBRIC_VERSION = 1;

/** Default readiness bar - matches the thread's "70–80% unblocked" ask. */
export const DEFAULT_THRESHOLD = 0.8;

const RUBRIC_STORAGE_KEY = 'prd_gate_rubric/v1';

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isCriterion(value: unknown): value is RubricCriterion {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.label === 'string' &&
    typeof c.description === 'string' &&
    typeof c.weight === 'number' &&
    (c.defaultOwner === 'PM' || c.defaultOwner === 'ENG')
  );
}

/** Load the active rubric (user override if present and valid, else default). */
export function loadRubric(): RubricCriterion[] {
  const storage = getStorage();
  if (!storage) return DEFAULT_RUBRIC;
  const raw = storage.getItem(RUBRIC_STORAGE_KEY);
  if (!raw) return DEFAULT_RUBRIC;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isCriterion)) {
      return parsed;
    }
  } catch {
    /* fall through to default */
  }
  return DEFAULT_RUBRIC;
}

export function saveRubric(rubric: RubricCriterion[]): void {
  getStorage()?.setItem(RUBRIC_STORAGE_KEY, JSON.stringify(rubric));
}

export function resetRubric(): void {
  getStorage()?.removeItem(RUBRIC_STORAGE_KEY);
}

/**
 * The gate threshold is ORG POLICY owned by engineering, not a PM control -
 * otherwise the bar just gets lowered until the gate is meaningless. It is set
 * once at deploy time via NEXT_PUBLIC_GATE_THRESHOLD and enforced server-side at
 * sign time; the client only reads it for display and pass/fail UX.
 */
export function getGateThreshold(): number {
  const raw = Number(process.env.NEXT_PUBLIC_GATE_THRESHOLD);
  return Number.isFinite(raw) && raw > 0 && raw <= 1 ? raw : DEFAULT_THRESHOLD;
}

/** Numeric contribution of a status toward the score. */
export function statusValue(status: FindingStatus): number {
  return status === 'present' ? 1 : status === 'weak' ? 0.5 : 0;
}
