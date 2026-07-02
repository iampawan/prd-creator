/**
 * Calibration samples for the Guide. A weak PRD (the kind that triggers
 * mid-sprint back-and-forth) and a strong one that clears the gate - so PMs can
 * run both through the gate and see the score difference for themselves.
 */

export const WEAK_PRD_SAMPLE = `# Chapter Rescheduling

We want to let writers reschedule their chapters more easily. Right now it's a bit clunky and users complain.

## Solution
Add a better rescheduling experience in the editor. It should be intuitive and fast.

## Features
- Reschedule a chapter
- Show upcoming schedule

Design will be shared later. We'll track engagement to measure success.
`;

export const STRONG_PRD_SAMPLE = `# Chapter Rescheduling v2

## Problem & Goal
Writers abandon the chapter-scheduling flow - 32% drop off at the date-picker step because they can't see conflicts with already-scheduled chapters. Goal: cut drop-off from 32% to under 15% within 6 weeks of launch.

## Existing Behavior
Today scheduling is single-date only. v6.2 added recurring drafts. Clients below v6.0 call the v1 scheduling endpoint and must keep the current single-date UI (no forced upgrade).

## Design
Figma: [Chapter Rescheduling v2](https://figma.com/design/EXAMPLE/reschedule) - frames included for default, loading, empty ("No chapters scheduled yet"), conflict-error, and success states.

## Impacted Flows & Surfaces
Affects the editor schedule panel, the publish queue, and scheduled-chapter push notifications. No change to payments or discovery.

## Edge Cases
- Slot taken between load and submit → show conflict error and re-fetch the slot list.
- Offline → queue the reschedule and retry on reconnect; show a pending badge.
- Chapter deleted mid-reschedule → cancel and toast "This chapter no longer exists."

## Empty / Loading / Error States
- Empty: "No chapters scheduled yet." Loading: skeleton rows. Error toast: "Couldn't reschedule - please try again."

## Localized Copy
All strings finalized and added to the l10n sheet (EN, HI, ID). Dates render in the user's locale.

## Impact on Writers
Existing scheduled chapters auto-migrate to the new model; writers get a one-time in-app notice; no action required from them.

## Success Metrics & Analytics
Metric: schedule completion rate ≥ 85%. Event: \`chapter_scheduled\` fired on success with { source, is_recurring, had_conflict }.

## Platform Scope
Android + iOS this release. Web is a fast-follow and is explicitly out of scope here.

## Dependencies & Constraints
Depends on scheduling-service v2 (owned by Platform, already live). Ships behind flag \`chapter_reschedule_v2\`.

## Acceptance Criteria
- Given a taken slot, when I submit, then I see a conflict error and the slot list refreshes.
- Given I'm offline, when I reschedule, then it queues and completes on reconnect.

## Out of Scope
Bulk rescheduling, calendar sync, and web parity - tracked separately.
`;
