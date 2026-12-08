// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import {
  SYNTHETIC_BROWSER_ARTIFACTS,
  SYNTHETIC_MEMORY_PROCESSES,
  SYNTHETIC_NETWORK_FLOWS,
  SYNTHETIC_WINDOWS_ARTIFACTS,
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

type ArtifactTabId = 'windows' | 'browser' | 'memory' | 'network';

const ARTIFACT_TABS: { id: ArtifactTabId; label: string; moduleCode: string }[] = [
  { id: 'windows', label: 'Windows Artifacts', moduleCode: 'M07' },
  { id: 'browser', label: 'Browser Profiles', moduleCode: 'M08' },
  { id: 'memory', label: 'Memory / RAM', moduleCode: 'M09' },
  { id: 'network', label: 'Network PCAP', moduleCode: 'M10' },
];

export function ArtifactsView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [activeTab, setActiveTab] = useState<ArtifactTabId>('windows');

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M07–M10 · Planned Specialist Investigation Modules</p>
          <h1>OS, browser, memory &amp; network</h1>
          <p className="muted-copy">
            Artifact-specific tables with source locators, raw vs normalized time semantics, and
            explicit module gating.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Investigation modules"
        />
      </header>

      <SyntheticBanner
        moduleCode="M07–M10"
        phaseNote="Windows/Browser adapters target Phase 5 (W4); RAM & PCAP target Phase 6 (W5) pending licensing and symbol clearance."
      />

      <div className="subtab-bar" role="tablist" aria-label="Investigation module categories">
        {ARTIFACT_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              className={`subtab-btn ${selected ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="mono-chip">{tab.moduleCode}</span>
            </button>
          );
        })}
      </div>

      {viewState === 'loading' && (
        <LoadingState
          title="Running isolated module query"
          detail="Simulating bounded adapter output validation and normalization."
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No normalized records for this module"
          detail="This module returns an explicit empty state when an evidence source lacks matching artifacts or is unsupported."
          actionLabel="Show synthetic fixtures"
          onAction={() => setViewState('populated')}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Unsupported build or missing parser symbols"
          detail="Simulated M09/M07 boundary failure: required Windows symbol table is unavailable offline or input artifact is truncated."
          errorCode="E_SYMBOLS_UNAVAILABLE"
          remediation="Hold module results rather than guessing values. Verify offline symbol cache or inspect raw diagnostic stderr."
          onRetry={() => setViewState('populated')}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <section
          className="panel"
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === 'windows' && (
            <>
              <div className="section-head">
                <div>
                  <h2>Windows artifacts (M07 · Planned)</h2>
                  <p className="muted-copy">
                    Safeguard: USBSTOR, Prefetch, and Shimcache entries are reported as observed
                    records with explicit interpretation limits.
                  </p>
                </div>
                <StatusBadge tone="planned" label="Adapter Pending (W4)" />
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Family</th>
                      <th scope="col">Artifact</th>
                      <th scope="col">Raw / UTC Time</th>
                      <th scope="col">Locator &amp; Parser</th>
                      <th scope="col">Interpretation Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_WINDOWS_ARTIFACTS.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <StatusBadge tone="observation" label={row.family} />
                        </td>
                        <td className="mono">{row.item}</td>
                        <td>
                          <div className="mono">{row.utcTimestamp}</div>
                          <div className="muted-copy mono">{row.rawTimestamp}</div>
                        </td>
                        <td>
                          <div className="mono">{row.locator}</div>
                          <div className="muted-copy mono">{row.parser}</div>
                        </td>
                        <td>{row.interpretationNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'browser' && (
            <>
              <div className="section-head">
                <div>
                  <h2>Browser profiles (M08 · Planned)</h2>
                  <p className="muted-copy">
                    Copied SQLite DB + WAL/SHM only. No password extraction or remote requests.
                  </p>
                </div>
                <StatusBadge tone="planned" label="WAL-Aware Preview" />
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Browser</th>
                      <th scope="col">Table</th>
                      <th scope="col">URL / Target</th>
                      <th scope="col">WAL State</th>
                      <th scope="col">UTC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_BROWSER_ARTIFACTS.map((row) => (
                      <tr key={row.id}>
                        <td>{row.browser}</td>
                        <td>{row.tableKind}</td>
                        <td>
                          <div className="mono">{row.urlOrTarget}</div>
                          <div className="muted-copy">{row.detail}</div>
                        </td>
                        <td>
                          <StatusBadge tone="verified" label={row.walState} />
                        </td>
                        <td className="mono">{row.utcTimestamp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'memory' && (
            <>
              <div className="section-head">
                <div>
                  <h2>Offline RAM dump inspection (M09 · Gated)</h2>
                  <p className="muted-copy">
                    Volatility 3 custom VSL and offline symbol prepackaging must clear W0/W5 licensing
                    before release inclusion.
                  </p>
                </div>
                <StatusBadge tone="warning" label="Held Pending License/Symbols" />
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">PID / PPID</th>
                      <th scope="col">Image</th>
                      <th scope="col">Command Line (Synthetic)</th>
                      <th scope="col">Gate Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_MEMORY_PROCESSES.map((proc) => (
                      <tr key={proc.pid}>
                        <td className="mono">
                          {proc.pid} / {proc.ppid}
                        </td>
                        <td className="mono">{proc.imageName}</td>
                        <td className="mono">{proc.commandLine}</td>
                        <td>
                          <StatusBadge tone="warning" label={proc.symbolState} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'network' && (
            <>
              <div className="section-head">
                <div>
                  <h2>Saved packet captures (M10 · Planned)</h2>
                  <p className="muted-copy">
                    Offline PCAP/PCAPNG decoding only; live capture drivers are outside v1 scope.
                  </p>
                </div>
                <StatusBadge tone="planned" label="TShark GPL Review Open" />
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Frames</th>
                      <th scope="col">Protocol</th>
                      <th scope="col">Endpoints (RFC 5737)</th>
                      <th scope="col">Summary</th>
                      <th scope="col">UTC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_NETWORK_FLOWS.map((flow) => (
                      <tr key={flow.frameRange}>
                        <td className="mono">{flow.frameRange}</td>
                        <td>
                          <StatusBadge tone="observation" label={flow.protocol} />
                        </td>
                        <td className="mono">
                          {flow.src} → {flow.dst}
                        </td>
                        <td>{flow.summary}</td>
                        <td className="mono">{flow.utcTimestamp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
