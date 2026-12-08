// SPDX-License-Identifier: Apache-2.0

import {
  ENGINE_READINESS,
  SYNTHETIC_CASE,
  SYNTHETIC_EVIDENCE,
} from '../../data/syntheticData';
import type { NavSectionId, RuntimeCheck } from '../../types/forensics';
import { RuntimeCheckCard } from '../RuntimeCheckCard';
import { StatusBadge, SyntheticBanner } from '../StateViews';

interface OverviewViewProps {
  check: RuntimeCheck;
  onCheckRuntime: () => void;
  onNavigate: (section: NavSectionId) => void;
}

export function OverviewView({
  check,
  onCheckRuntime,
  onNavigate,
}: OverviewViewProps) {
  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">Phase 0 Foundation · Prototype Dashboard Shell</p>
          <h1>Workstation overview</h1>
          <p className="muted-copy">
            Review the offline Windows x64 workstation prototype and check the local runtime.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('analysis')}
          >
            Open synthetic analysis
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('reports')}
          >
            Theme &amp; preferences
          </button>
        </div>
      </header>

      <SyntheticBanner
        moduleCode="Phase 0"
        phaseNote="Check runtime makes a live Rust IPC call to the bundled SQLite engine."
      />
      <RuntimeCheckCard check={check} onCheckRuntime={onCheckRuntime} />

      <div className="kpi-grid" aria-label="Workstation summary metrics">
        <article className="panel kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Prototype Case</span>
            <StatusBadge tone="planned" label="Synthetic" />
          </div>
          <p className="kpi-value mono">{SYNTHETIC_CASE.caseId}</p>
          <p className="kpi-sub">
            {SYNTHETIC_EVIDENCE.length} synthetic sources
          </p>
        </article>

        <article className="panel kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Network Posture</span>
            <StatusBadge tone="verified" label="Offline-first" />
          </div>
          <p className="kpi-value">0 remote calls</p>
          <p className="kpi-sub">Bundled assets &amp; local IPC only (CSP enforced)</p>
        </article>

        <article className="panel kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Backend Case Store</span>
            <StatusBadge tone="planned" label="Phase 2" />
          </div>
          <p className="kpi-value">In-memory probe</p>
          <p className="kpi-sub">Per-case SQLite migrations planned for Phase 2</p>
        </article>

        <article className="panel kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Engine Smoke Trials</span>
            <StatusBadge tone="warning" label="Gated" />
          </div>
          <p className="kpi-value">2 / 4 trialed</p>
          <p className="kpi-sub">TSK 4.15.0 &amp; SQLite 3.54.1 passed Phase 0 smoke</p>
        </article>
      </div>

      <div className="two-col-grid">
        <section className="panel" aria-labelledby="case-context-heading">
          <div className="section-head">
            <div>
              <h2 id="case-context-heading">Synthetic case workspace</h2>
              <p className="muted-copy">
                Preview of planned M01 case metadata and separated storage paths.
              </p>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onNavigate('evidence')}
            >
              Inspect evidence
            </button>
          </div>
          <dl className="meta-dl">
            <div>
              <dt>Case title</dt>
              <dd>{SYNTHETIC_CASE.title}</dd>
            </div>
            <div>
              <dt>Authorized scope</dt>
              <dd>{SYNTHETIC_CASE.scope}</dd>
            </div>
            <div>
              <dt>Time-zone basis</dt>
              <dd>{SYNTHETIC_CASE.timezoneBasis}</dd>
            </div>
            <div>
              <dt>Case SQLite path</dt>
              <dd className="mono">{SYNTHETIC_CASE.caseDbPath}</dd>
            </div>
            <div>
              <dt>Exports directory</dt>
              <dd className="mono">{SYNTHETIC_CASE.exportsDir}</dd>
            </div>
          </dl>
        </section>

        <section className="panel" aria-labelledby="engine-readiness-heading">
          <div className="section-head">
            <div>
              <h2 id="engine-readiness-heading">Engine &amp; feasibility posture</h2>
              <p className="muted-copy">
                Aligned with ROADMAP.md and BLOCKERS.md release gates.
              </p>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onNavigate('jobs')}
            >
              View jobs
            </button>
          </div>
          <ul className="compact-list">
            {ENGINE_READINESS.map((engine) => (
              <li key={engine.name} className="compact-list-item">
                <div>
                  <strong>{engine.name}</strong>
                  <p className="muted-copy">{engine.licenseNote}</p>
                </div>
                <StatusBadge
                  tone={
                    engine.status === 'Verified Smoke'
                      ? 'verified'
                      : engine.status === 'Pending Trial'
                        ? 'warning'
                        : 'planned'
                  }
                  label={engine.status}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
