// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import { SYNTHETIC_TIMELINE } from '../../data/syntheticData';
import type { TimelineEventRow, ViewStateMode } from '../../types/forensics';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatePreviewToolbar,
  StatusBadge,
  SyntheticBanner,
} from '../StateViews';

type EpistemicFilter = 'all' | 'observation' | 'inference' | 'examiner';

const TIMELINE_BUCKETS = [
  { label: '08:40–08:45Z', start: Date.parse('2026-12-06T08:40Z'), end: Date.parse('2026-12-06T08:46Z') },
  { label: '08:46–08:55Z', start: Date.parse('2026-12-06T08:46Z'), end: Date.parse('2026-12-06T08:56Z') },
];

export function TimelineView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [kindFilter, setKindFilter] = useState<EpistemicFilter>('all');
  const [notes, setNotes] = useState<string[]>([
    'Examiner prototype note: The download and Prefetch records share a filename. Binary identity remains unverified.',
  ]);
  const [draftNote, setDraftNote] = useState('');

  const visibleEvents = SYNTHETIC_TIMELINE.filter(
    (event) => kindFilter === 'all' || event.epistemicKind === kindFilter,
  );
  const visibleTimes = visibleEvents.flatMap(
    (event) => event.utcTimestamp === null ? [] : [Date.parse(event.utcTimestamp)],
  );
  const distribution = [
    ...TIMELINE_BUCKETS.map(({ label, start, end }) => ({
      label,
      count: visibleTimes.filter((time) => start <= time && time < end).length,
    })),
    { label: 'UTC unresolved', count: visibleEvents.length - visibleTimes.length },
  ];

  function handleAddNote(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = draftNote.trim();
    if (!trimmed) return;
    setNotes((prev) => [`${trimmed} (session prototype note — not persisted)`, ...prev]);
    setDraftNote('');
  }

  function renderEpistemicBadge(kind: TimelineEventRow['epistemicKind']) {
    if (kind === 'observation') return <StatusBadge tone="observation" label="Observed" />;
    if (kind === 'inference') return <StatusBadge tone="inference" label="Rule Inference" />;
    return <StatusBadge tone="examiner" label="Examiner Note" />;
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M11 · Planned Normalized Timeline &amp; Correlation</p>
          <h1>Timeline &amp; findings</h1>
          <p className="muted-copy">
            Synthetic event sequence with raw timestamps, time-zone basis, and precision.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Timeline"
        />
      </header>

      <SyntheticBanner
        moduleCode="M11"
        phaseNote="Interactive ECharts timeline bins and SQLite correlation queries are planned for Phase 6 (W6)."
      />

      {viewState === 'loading' && (
        <LoadingState
          title="Aggregating timeline bins"
          detail="Simulating bounded UTC sort and rule correlation across synthetic artifacts."
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No timeline events loaded"
          detail="Restore the synthetic events to preview the timeline."
          actionLabel="Reset to synthetic timeline"
          onAction={() => {
            setKindFilter('all');
            setViewState('populated');
          }}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Timestamp normalization encountered invalid clock basis"
          detail="Simulated M11 warning: one or more FAT records lack explicit time-zone offset metadata."
          errorCode="E_TZ_AMBIGUOUS"
          remediation="Return to the timeline to view the raw FAT time and its unresolved UTC status."
          onRetry={() => setViewState('populated')}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <>
          <section className="panel" aria-labelledby="timeline-density-heading">
            <div className="section-head">
              <div>
                <h2 id="timeline-density-heading">Event distribution &amp; epistemic filter</h2>
                <p className="muted-copy">
                  Filter the chart and event log by evidence standing.
                </p>
              </div>
              <div className="filter-pills" role="group" aria-label="Filter timeline by standing">
                {(
                  [
                    ['all', `All (${SYNTHETIC_TIMELINE.length})`],
                    ['observation', 'Observed'],
                    ['inference', 'Rule Inference'],
                    ['examiner', 'Examiner'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`btn-ghost btn-xs ${kindFilter === id ? 'is-active' : ''}`}
                    aria-pressed={kindFilter === id}
                    onClick={() => setKindFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="timeline-bars" role="group" aria-label="Filtered timeline event counts">
              {distribution.map(({ label, count }) => (
                <div className="timeline-bar-row" key={label}>
                  <span className="mono">{label}</span>
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ width: `${100 * count / SYNTHETIC_TIMELINE.length}%` }} />
                  </div>
                  <span className="mono">{count} {count === 1 ? 'event' : 'events'}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel" aria-labelledby="timeline-table-heading">
            <h2 id="timeline-table-heading">Event log ({visibleEvents.length})</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Standing</th>
                    <th scope="col">UTC / Raw Time</th>
                    <th scope="col">Precision / Basis</th>
                    <th scope="col">Description &amp; Caveat</th>
                    <th scope="col">Locator</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEvents.map((evt) => (
                    <tr key={evt.eventId}>
                      <td>{renderEpistemicBadge(evt.epistemicKind)}</td>
                      <td>
                        <div className="mono">{evt.utcTimestamp ?? 'UTC unresolved'}</div>
                        <div className="muted-copy mono">{evt.rawTimestamp}</div>
                      </td>
                      <td>
                        <div>{evt.precision}</div>
                        <div className="muted-copy">{evt.timezoneBasis}</div>
                      </td>
                      <td>
                        <div>{evt.description}</div>
                        {evt.caveat && <div className="caveat-line">{evt.caveat}</div>}
                      </td>
                      <td className="mono">{evt.locator}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel" aria-labelledby="notes-heading">
            <h2 id="notes-heading">Examiner review notes (prototype session)</h2>
            <form className="note-form" onSubmit={handleAddNote}>
              <label className="sr-only" htmlFor="examiner-note-input">
                Add session examiner note
              </label>
              <input
                id="examiner-note-input"
                type="text"
                className="text-input"
                placeholder="Record an examiner note distinguishing verified facts from hypotheses…"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
              />
              <button type="submit" className="btn-secondary btn-sm">
                Add prototype note
              </button>
            </form>
            <ul className="compact-list">
              {notes.map((note, idx) => (
                <li key={idx} className="compact-list-item">
                  <span>{note}</span>
                  <StatusBadge tone="examiner" label="Examiner" />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
