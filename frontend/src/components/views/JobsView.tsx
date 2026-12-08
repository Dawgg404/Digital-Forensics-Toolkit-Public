// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from 'react';
import { E01_FIXTURE_MEDIA_BYTES, INITIAL_SYNTHETIC_JOBS } from '../../data/syntheticData';
import type { JobItem, ViewStateMode } from '../../types/forensics';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatePreviewToolbar,
  StatusBadge,
  SyntheticBanner,
} from '../StateViews';

export function JobsView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [jobs, setJobs] = useState<JobItem[]>(INITIAL_SYNTHETIC_JOBS);

  useEffect(() => {
    const hasRunning = jobs.some((j) => j.status === 'running');
    if (!hasRunning) return;
    const timer = window.setInterval(() => {
      setJobs((prev) =>
        prev.map((job) => {
          if (job.status !== 'running') return job;
          const nextPct = Math.min(100, job.progressPct + 25);
          const nextBytes = Math.round((job.totalBytes * nextPct) / 100);
          if (nextPct >= 100) {
            return {
              ...job,
              status: 'succeeded',
              progressPct: 100,
              processedBytes: job.totalBytes,
              exitCode: 0,
              stderrSummary: 'Simulated bounded worker completed cleanly (prototype state).',
            };
          }
          return {
            ...job,
            progressPct: nextPct,
            processedBytes: nextBytes,
          };
        }),
      );
    }, 650);
    return () => window.clearInterval(timer);
  }, [jobs]);

  function startSimulatedJob() {
    const nextNum = 101 + jobs.length;
    const newJob: JobItem = {
      jobId: `JOB-SYN-${nextNum}`,
      attempt: 1,
      taskName: 'Read-only partition enumeration (synthetic E01)',
      worker: 'tsk-mmls (prototype simulation)',
      target: 'EVD-SYN-002 (read-only)',
      destination: 'case.sqlite manifest (no evidence write)',
      status: 'running',
      progressPct: 25,
      processedBytes: E01_FIXTURE_MEDIA_BYTES / 4,
      totalBytes: E01_FIXTURE_MEDIA_BYTES,
      readErrors: 0,
      startedUtc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      exitCode: null,
      stderrSummary: 'Simulated progress. No worker launched.',
    };
    setJobs((prev) => [newJob, ...prev]);
    setViewState('populated');
  }

  function cancelJob(jobId: string) {
    setJobs((prev) =>
      prev.map((job) =>
        job.jobId === jobId && job.status === 'running'
          ? {
              ...job,
              status: 'cancelled',
              exitCode: 130,
              stderrSummary: 'Cancelled by examiner; partial outputs marked incomplete.',
            }
          : job,
      ),
    );
  }

  function retryAsNewAttempt(sourceJob: JobItem) {
    const [originalJobId] = sourceJob.jobId.split('-R', 1);
    const startedUtc = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    setJobs((prev) => {
      const attempt = 1 + prev
        .filter((job) => job.jobId === originalJobId || job.jobId.startsWith(`${originalJobId}-R`))
        .reduce((max, job) => Math.max(max, job.attempt), sourceJob.attempt);
      const retryJob: JobItem = {
        ...sourceJob,
        jobId: `${originalJobId}-R${attempt}`,
        attempt,
        status: 'running',
        progressPct: 25,
        processedBytes: Math.round(sourceJob.totalBytes * 0.25),
        readErrors: 0,
        startedUtc,
        exitCode: null,
        stderrSummary: `Retry attempt #${attempt} (prior attempt preserved).`,
      };
      return [retryJob, ...prev];
    });
  }

  function badgeForJob(status: JobItem['status']) {
    if (status === 'succeeded') return <StatusBadge tone="verified" label="Succeeded" />;
    if (status === 'running') return <StatusBadge tone="running" label="Running" />;
    if (status === 'partial') return <StatusBadge tone="warning" label="Partial" />;
    if (status === 'cancelled') return <StatusBadge tone="warning" label="Cancelled" />;
    if (status === 'failed') return <StatusBadge tone="error" label="Failed" />;
    return <StatusBadge tone="planned" label="Queued" />;
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M02 / M05 · Planned Background Workers &amp; Recovery</p>
          <h1>Jobs &amp; recovery queue</h1>
          <p className="muted-copy">
            Deterministic worker progress, explicit cancellation, non-destructive retry attempts,
            and read-error preservation. No decorative animation runs during active jobs.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Jobs queue"
        />
      </header>

      <SyntheticBanner
        moduleCode="M02 / M05"
        phaseNote="Job progress, cancellation, and retry are simulated in memory."
      />

      {viewState === 'loading' && (
        <LoadingState
          title="Reading job attempt ledger"
          detail="Simulating bounded query over queued, running, and completed worker attempts."
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No background jobs recorded"
          detail="Start a synthetic verification or partition inspection job to test progress and cancellation states."
          actionLabel="Start synthetic job"
          onAction={startSimulatedJob}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Worker terminated after exceeding output cap"
          detail="Simulated BoundedWorker failure: diagnostic stderr exceeded 16 KiB bound or process timed out."
          errorCode="E_WORKER_BOUND_EXCEEDED"
          remediation="Return to the sample queue to clear the simulated failure."
          onRetry={startSimulatedJob}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <section className="panel" aria-labelledby="jobs-panel-heading">
          <div className="section-head">
            <div>
              <h2 id="jobs-panel-heading">Worker attempts ({jobs.length})</h2>
              <p className="muted-copy">
                Retries always create a new attempt record so prior failures and error maps stay intact.
              </p>
            </div>
            <button type="button" className="btn-primary btn-sm" onClick={startSimulatedJob}>
              Simulate bounded job
            </button>
          </div>

          <div className="job-list">
            {jobs.map((job) => (
              <article key={job.jobId} className="job-card">
                <div className="job-card-head">
                  <div>
                    <div className="job-title-row">
                      <span className="mono-chip">{job.jobId}</span>
                      <span className="mono-chip">Attempt #{job.attempt}</span>
                      {badgeForJob(job.status)}
                    </div>
                    <h3>{job.taskName}</h3>
                    <p className="muted-copy mono">
                      Worker: {job.worker} · Target: {job.target}
                    </p>
                  </div>

                  <div className="job-actions">
                    {job.status === 'running' ? (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => cancelJob(job.jobId)}
                      >
                        Cancel job
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => retryAsNewAttempt(job)}
                      >
                        Retry as new attempt
                      </button>
                    )}
                  </div>
                </div>

                <div className="progress-row">
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`${job.taskName} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={job.progressPct}
                  >
                    <div className="progress-fill" style={{ width: `${job.progressPct}%` }} />
                  </div>
                  <span className="mono">{job.progressPct}%</span>
                </div>

                <dl className="meta-dl meta-dl-inline">
                  <div>
                    <dt>Destination</dt>
                    <dd className="mono">{job.destination}</dd>
                  </div>
                  <div>
                    <dt>Read errors</dt>
                    <dd>{job.readErrors} {job.readErrors === 1 ? 'sector' : 'sectors'}</dd>
                  </div>
                  <div>
                    <dt>Exit code</dt>
                    <dd className="mono">{job.exitCode ?? 'Running'}</dd>
                  </div>
                  <div>
                    <dt>Diagnostics</dt>
                    <dd>{job.stderrSummary}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
