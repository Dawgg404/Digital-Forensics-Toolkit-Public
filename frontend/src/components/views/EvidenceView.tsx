// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import {
  SYNTHETIC_CASE,
  SYNTHETIC_CUSTODY_LOG,
  SYNTHETIC_EVIDENCE,
} from '../../data/syntheticData';
import type { ViewStateMode } from '../../types/forensics';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatePreviewToolbar,
  StatusBadge,
  SyntheticBanner,
} from '../StateViews';

function formatBytes(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MiB (${bytes.toLocaleString()} B)`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB (${bytes.toLocaleString()} B)`;
  return `${bytes} B`;
}

export function EvidenceView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [selectedId, setSelectedId] = useState<string>(SYNTHETIC_EVIDENCE[0].evidenceId);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  const selected =
    SYNTHETIC_EVIDENCE.find((item) => item.evidenceId === selectedId) ?? SYNTHETIC_EVIDENCE[0];

  function handleSimulatedVerify() {
    setVerifyMessage(
      `Preview: ${selected.evidenceId} shows the recorded fixture digest. No hash was computed.`,
    );
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M01–M03 · Planned Case &amp; Evidence Management</p>
          <h1>Evidence &amp; custody register</h1>
          <p className="muted-copy">
            Read-only source registration, SHA-256 baseline verification, destination separation,
            and hash-chained audit events.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Evidence register"
        />
      </header>

      <SyntheticBanner
        moduleCode="M01–M03"
        phaseNote="Case SQLite migrations and real SHA-256 streaming workers are scheduled for Phase 2–3."
      />

      {viewState === 'loading' && (
        <LoadingState
          title="Loading evidence inventory"
          detail="Simulating bounded SQLite query over case evidence items and custody events."
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No evidence items registered in this case"
          detail="Load the synthetic fixture list to preview evidence registration."
          actionLabel="Load synthetic fixture items"
          onAction={() => setViewState('populated')}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Source handle or hash verification failed"
          detail="Simulated read error: source path could not be opened read-only or hash mismatch detected (fail-closed)."
          errorCode="E_READONLY_VERIFY_SIM"
          remediation="Return to the synthetic fixture list to clear the simulated error."
          onRetry={() => setViewState('populated')}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <>
          <section className="panel" aria-labelledby="evd-table-heading">
            <div className="section-head">
              <div>
                <h2 id="evd-table-heading">Registered evidence sources</h2>
                <p className="muted-copy">
                  Select a synthetic item to inspect provenance and storage separation details.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={!selected.sha256}
                onClick={handleSimulatedVerify}
              >
                Preview hash check
              </button>
            </div>

            {verifyMessage && (
              <div className="inline-notice" role="status" aria-live="polite">
                <StatusBadge tone="planned" label="Preview" />
                <span>{verifyMessage}</span>
              </div>
            )}

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Label</th>
                    <th scope="col">Source type</th>
                      <th scope="col">Source size</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {SYNTHETIC_EVIDENCE.map((item) => {
                    const isSelected = item.evidenceId === selected.evidenceId;
                    return (
                      <tr
                        key={item.evidenceId}
                        className={isSelected ? 'is-selected' : undefined}
                      >
                        <td className="mono">{item.evidenceId}</td>
                        <td>
                          <button
                            type="button"
                            className="table-select-btn"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedId(item.evidenceId);
                              setVerifyMessage(null);
                            }}
                          >
                            {item.label}
                          </button>
                        </td>
                        <td>{item.sourceType}</td>
                        <td className="mono">{formatBytes(item.sizeBytes)}</td>
                        <td>
                          <StatusBadge tone="planned" label={item.sha256 ? 'Fixture digest recorded' : 'Illustrative only'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="two-col-grid">
            <section className="panel" aria-labelledby="evd-detail-heading">
              <h2 id="evd-detail-heading">Selected source provenance · {selected.evidenceId}</h2>
              <dl className="meta-dl">
                <div>
                  <dt>Source path</dt>
                  <dd className="mono">{selected.sourcePath}</dd>
                </div>
                <div>
                  <dt>Acquisition method</dt>
                  <dd>{selected.acquisitionMethod}</dd>
                </div>
                {selected.mediaSizeBytes !== undefined && (
                  <div>
                    <dt>Decoded media size</dt>
                    <dd className="mono">{formatBytes(selected.mediaSizeBytes)}</dd>
                  </div>
                )}
                <div>
                  <dt>SHA-256 (Primary)</dt>
                  <dd className="mono hash-break">{selected.sha256 ?? 'Unavailable'}</dd>
                </div>
                <div>
                  <dt>MD5 (Legacy comparator)</dt>
                  <dd className="mono hash-break">{selected.md5Legacy ?? 'Unavailable'}</dd>
                </div>
                <div>
                  <dt>Derived workspace</dt>
                  <dd className="mono">{SYNTHETIC_CASE.derivedDir}</dd>
                </div>
                <div>
                  <dt>Read errors</dt>
                  <dd>{selected.readErrors === null ? 'Unmeasured' : `${selected.readErrors} sectors`}</dd>
                </div>
              </dl>
            </section>

            <section className="panel" aria-labelledby="custody-heading">
              <div className="section-head">
                <div>
                  <h2 id="custody-heading">Custody log preview</h2>
                  <p className="muted-copy">
                    Sample events with illustrative hash prefixes.
                  </p>
                </div>
                <StatusBadge tone="planned" label="Synthetic log" />
              </div>
              <div className="table-wrap">
                <table className="data-table data-table-compact">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">UTC</th>
                      <th scope="col">Action</th>
                      <th scope="col">Chain</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_CUSTODY_LOG.map((entry) => (
                      <tr key={entry.seq}>
                        <td className="mono">{entry.seq}</td>
                        <td className="mono">{entry.utcTimestamp}</td>
                        <td>
                          <strong>{entry.action}</strong>
                          <div className="muted-copy">{entry.targetId} · {entry.actor}</div>
                        </td>
                        <td className="mono">
                          {entry.priorHashPrefix} → {entry.eventHashPrefix}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
