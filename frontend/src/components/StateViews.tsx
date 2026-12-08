// SPDX-License-Identifier: Apache-2.0

import type { SemanticTone, ViewStateMode } from '../types/forensics';
import {
  ActivityIcon,
  AlertOctagonIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
} from './Icons';

interface StatusBadgeProps {
  tone: SemanticTone;
  label: string;
}

export function StatusBadge({ tone, label }: StatusBadgeProps) {
  const icon =
    tone === 'verified' || tone === 'observation' ? (
      <CheckCircleIcon size={13} />
    ) : tone === 'warning' || tone === 'inference' ? (
      <AlertTriangleIcon size={13} />
    ) : tone === 'error' ? (
      <AlertOctagonIcon size={13} />
    ) : tone === 'running' ? (
      <ActivityIcon size={13} />
    ) : (
      <InfoIcon size={13} />
    );

  return (
    <span className={`badge badge-${tone}`}>
      {icon}
      <span>{label}</span>
    </span>
  );
}

interface SyntheticBannerProps {
  moduleCode: string;
  phaseNote: string;
}

export function SyntheticBanner({ moduleCode, phaseNote }: SyntheticBannerProps) {
  return (
    <div className="synthetic-banner" role="note" aria-label="Synthetic prototype data notice">
      <div className="synthetic-banner-title">
        <StatusBadge tone="planned" label="SYNTHETIC PROTOTYPE DATA" />
        <span className="mono-chip">{moduleCode}</span>
      </div>
      <p>
        Demonstration only. Case records and forensic actions use synthetic data. The prototype
        opens no evidence sources, runs no forensic workers, and writes no reports. {phaseNote}
      </p>
    </div>
  );
}

interface StatePreviewToolbarProps {
  viewState: ViewStateMode;
  onChange: (next: ViewStateMode) => void;
  contextLabel: string;
}

const STATE_OPTIONS: { id: ViewStateMode; label: string }[] = [
  { id: 'populated', label: 'Loaded (Synthetic)' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
];

export function StatePreviewToolbar({
  viewState,
  onChange,
  contextLabel,
}: StatePreviewToolbarProps) {
  return (
    <div className="state-toolbar" role="group" aria-label={`${contextLabel} UI state preview`}>
      <span className="state-toolbar-label">Preview state:</span>
      <div className="state-toolbar-buttons">
        {STATE_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`btn-ghost btn-xs ${viewState === option.id ? 'is-active' : ''}`}
            aria-pressed={viewState === option.id}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface LoadingStateProps {
  title: string;
  detail: string;
  rows?: number;
}

export function LoadingState({ title, detail, rows = 4 }: LoadingStateProps) {
  return (
    <section className="state-card state-loading" role="status" aria-live="polite" aria-busy="true">
      <div className="state-card-header">
        <StatusBadge tone="running" label="Loading bounded query" />
        <h3>{title}</h3>
        <p>{detail}</p>
      </div>
      <div className="skeleton-stack" aria-hidden="true">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="skeleton-row">
            <span className="skeleton-bar skeleton-bar-sm" />
            <span className="skeleton-bar skeleton-bar-lg" />
            <span className="skeleton-bar skeleton-bar-md" />
          </div>
        ))}
      </div>
    </section>
  );
}

interface EmptyStateProps {
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
  secondaryNote?: string;
}

export function EmptyState({
  title,
  detail,
  actionLabel,
  onAction,
  secondaryNote,
}: EmptyStateProps) {
  return (
    <section className="state-card state-empty" role="status" aria-live="polite">
      <StatusBadge tone="planned" label="No records in scope" />
      <h3>{title}</h3>
      <p>{detail}</p>
      {secondaryNote && <p className="state-secondary">{secondaryNote}</p>}
      <div className="state-actions">
        <button type="button" className="btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      </div>
    </section>
  );
}

interface ErrorStateProps {
  title: string;
  detail: string;
  errorCode: string;
  remediation: string;
  onRetry: () => void;
  onReset?: () => void;
}

export function ErrorState({
  title,
  detail,
  errorCode,
  remediation,
  onRetry,
  onReset,
}: ErrorStateProps) {
  return (
    <section className="state-card state-error" role="alert" aria-live="assertive">
      <div className="state-error-top">
        <StatusBadge tone="error" label="Operation blocked or failed" />
        <span className="mono-chip">{errorCode}</span>
      </div>
      <h3>{title}</h3>
      <p>{detail}</p>
      <p className="state-remediation">{remediation}</p>
      <div className="state-actions">
        <button type="button" className="btn-primary" onClick={onRetry}>
          Retry operation
        </button>
        {onReset && (
          <button type="button" className="btn-secondary" onClick={onReset}>
            Return to synthetic data
          </button>
        )}
      </div>
    </section>
  );
}
