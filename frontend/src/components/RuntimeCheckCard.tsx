// SPDX-License-Identifier: Apache-2.0

import type { RuntimeCheck } from '../types/forensics';
import { StatusBadge } from './StateViews';

interface RuntimeCheckCardProps {
  check: RuntimeCheck;
  onCheckRuntime: () => void;
}

/**
 * Preserved Phase 0 Desktop Runtime & SQLite Check panel.
 * Retains exact accessible button name ("Check runtime") and status labels
 * expected by scripts/Test-DesktopSmoke.ps1.
 */
export function RuntimeCheckCard({ check, onCheckRuntime }: RuntimeCheckCardProps) {
  return (
    <section className="panel runtime-card" aria-labelledby="runtime-heading">
      <div className="runtime-header">
        <div>
          <div className="runtime-title-row">
            <h2 id="runtime-heading">Desktop runtime</h2>
            {check.state === 'passed' && <StatusBadge tone="verified" label="IPC + SQLite Verified" />}
            {check.state === 'running' && <StatusBadge tone="running" label="Checking" />}
            {check.state === 'failed' && <StatusBadge tone="error" label="Unavailable" />}
            {check.state === 'idle' && <StatusBadge tone="planned" label="Phase 0 Live Check" />}
          </div>
          <p className="muted-copy">
            Verify that the interface can reach Rust and query the bundled SQLite engine.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={check.state === 'running'}
          onClick={onCheckRuntime}
        >
          {check.state === 'running' ? 'Checking…' : 'Check runtime'}
        </button>
      </div>

      <div className="runtime-result" role="status" aria-live="polite">
        {check.state === 'idle' && <p className="muted-copy">Runtime check ready.</p>}
        {check.state === 'running' && <p className="muted-copy">Contacting the Rust backend.</p>}
        {check.state === 'failed' && (
          <div className="runtime-error-box">
            <p className="error-text">
              Runtime check failed. Check that the Windows desktop app is running, then retry.
            </p>
            <p className="runtime-detail">{check.detail}</p>
          </div>
        )}
        {check.state === 'passed' && (
          <>
            <p className="passed-text">Rust backend and SQLite available.</p>
            <dl className="runtime-dl">
              <div>
                <dt>App version</dt>
                <dd>{check.status.version}</dd>
              </div>
              <div>
                <dt>Platform</dt>
                <dd>{check.status.platform}</dd>
              </div>
              <div>
                <dt>Architecture</dt>
                <dd>{check.status.architecture}</dd>
              </div>
              <div>
                <dt>SQLite</dt>
                <dd>{check.status.sqlite_version}</dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </section>
  );
}
