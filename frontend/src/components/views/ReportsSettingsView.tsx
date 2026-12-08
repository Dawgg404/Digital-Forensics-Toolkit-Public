// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import { ENGINE_READINESS, SYNTHETIC_CASE, SYNTHETIC_EVIDENCE } from '../../data/syntheticData';
import type { DensityMode, MotionPreference, ThemeMode } from '../../types/forensics';
import { StatusBadge, SyntheticBanner } from '../StateViews';

interface ReportsSettingsViewProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  density: DensityMode;
  onDensityChange: (density: DensityMode) => void;
  motionPreference: MotionPreference;
  onMotionPreferenceChange: (pref: MotionPreference) => void;
}

export function ReportsSettingsView({
  theme,
  onThemeChange,
  density,
  onDensityChange,
  motionPreference,
  onMotionPreferenceChange,
}: ReportsSettingsViewProps) {
  const [redactPaths, setRedactPaths] = useState(true);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  function handlePreviewExport() {
    setExportStatus(
      `Preview for SNAP-SYN-20261207 with path redaction ${redactPaths ? 'on' : 'off'}. No manifest or report file was created.`,
    );
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">Phase 1 Settings &amp; M12 Planned Reporting</p>
          <h1>Reports &amp; workstation settings</h1>
          <p className="muted-copy">
            Local offline appearance preferences (persisted in browser storage) and frozen report
            snapshot verification preview.
          </p>
        </div>
      </header>

      <div className="two-col-grid">
        <section className="panel" aria-labelledby="settings-heading">
          <h2 id="settings-heading">Workstation preferences</h2>
          <p className="muted-copy">
            Applies immediately across the dashboard shell and saves locally without network calls.
          </p>

          <div className="settings-list">
            <div className="setting-row">
              <div>
                <strong>Color theme</strong>
                <p className="muted-copy">High-contrast neutral slate palette with semantic status icons.</p>
              </div>
              <div className="segmented" role="group" aria-label="Color theme">
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${theme === 'dark' ? 'is-active' : ''}`}
                  aria-pressed={theme === 'dark'}
                  onClick={() => onThemeChange('dark')}
                >
                  Dark
                </button>
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${theme === 'light' ? 'is-active' : ''}`}
                  aria-pressed={theme === 'light'}
                  onClick={() => onThemeChange('light')}
                >
                  Light
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <strong>Table &amp; inspector density</strong>
                <p className="muted-copy">Adjust padding for high-volume artifact tables.</p>
              </div>
              <div className="segmented" role="group" aria-label="Table density">
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${density === 'comfortable' ? 'is-active' : ''}`}
                  aria-pressed={density === 'comfortable'}
                  onClick={() => onDensityChange('comfortable')}
                >
                  Comfortable
                </button>
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${density === 'compact' ? 'is-active' : ''}`}
                  aria-pressed={density === 'compact'}
                  onClick={() => onDensityChange('compact')}
                >
                  Compact
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <strong>Motion preference</strong>
                <p className="muted-copy">Honors OS reduced-motion setting or forces zero transitions.</p>
              </div>
              <div className="segmented" role="group" aria-label="Motion preference">
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${motionPreference === 'system' ? 'is-active' : ''}`}
                  aria-pressed={motionPreference === 'system'}
                  onClick={() => onMotionPreferenceChange('system')}
                >
                  System
                </button>
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${motionPreference === 'reduced' ? 'is-active' : ''}`}
                  aria-pressed={motionPreference === 'reduced'}
                  onClick={() => onMotionPreferenceChange('reduced')}
                >
                  Reduced
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="report-preview-heading">
          <div className="section-head">
            <div>
              <h2 id="report-preview-heading">Frozen report snapshot preview</h2>
              <p className="muted-copy">
                M12 (Planned): exports escape local HTML/CSV/JSON and include SHA-256 verification manifests.
              </p>
            </div>
            <StatusBadge tone="planned" label="M12 Preview" />
          </div>

          <SyntheticBanner
            moduleCode="M12"
            phaseNote="Offline PDF printing and snapshot freezing await Phase 7 backend implementation."
          />

          <div className="report-controls">
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={redactPaths}
                onChange={(e) => {
                  setRedactPaths(e.target.checked);
                  setExportStatus(null);
                }}
              />
              <span>Redact local workstation user paths in export preview</span>
            </label>
            <button type="button" className="btn-primary btn-sm" onClick={handlePreviewExport}>
              Preview manifest
            </button>
          </div>

          {exportStatus && (
            <div className="inline-notice" role="status" aria-live="polite">
              <StatusBadge tone="planned" label="Dry Run" />
              <span>{exportStatus}</span>
            </div>
          )}

          <dl className="meta-dl">
            <div>
              <dt>Snapshot case</dt>
              <dd className="mono">{SYNTHETIC_CASE.caseId}</dd>
            </div>
            <div>
              <dt>Path display</dt>
              <dd className="mono">
                {redactPaths
                  ? 'E:\\local-exports\\[REDACTED]\\report.html'
                  : `${SYNTHETIC_CASE.exportsDir}report.html`}
              </dd>
            </div>
            <div>
              <dt>Included sources</dt>
              <dd>{SYNTHETIC_EVIDENCE.map((e) => e.evidenceId).join(', ')}</dd>
            </div>
            <div>
              <dt>Limitations statement</dt>
              <dd>
                Synthetic prototype snapshot; unvalidated modules held per BLOCKERS.md.
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="panel" aria-labelledby="engine-matrix-heading">
        <h2 id="engine-matrix-heading">Offline engine &amp; licensing register</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Component</th>
                <th scope="col">Role</th>
                <th scope="col">Target Phase</th>
                <th scope="col">Readiness</th>
                <th scope="col">Terms / Notes</th>
              </tr>
            </thead>
            <tbody>
              {ENGINE_READINESS.map((engine) => (
                <tr key={engine.name}>
                  <td><strong>{engine.name}</strong></td>
                  <td>{engine.role}</td>
                  <td className="mono">{engine.phase}</td>
                  <td>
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
                  </td>
                  <td>{engine.licenseNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
