// SPDX-License-Identifier: Apache-2.0

import { useMemo, useState } from 'react';
import { SYNTHETIC_FILES, SYNTHETIC_TREE } from '../../data/syntheticData';
import type { EvidenceTreeNode, ViewStateMode } from '../../types/forensics';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatePreviewToolbar,
  StatusBadge,
  SyntheticBanner,
} from '../StateViews';

function collectNodeIds(node: EvidenceTreeNode): string[] {
  const childrenIds = (node.children ?? []).flatMap(collectNodeIds);
  return [node.id, ...childrenIds];
}

export function AnalysisView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [selectedTreeId, setSelectedTreeId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyDeleted, setOnlyDeleted] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string>(SYNTHETIC_FILES[0].recordId);

  const nodeScopeIds = useMemo(() => {
    if (selectedTreeId === 'all') return null;
    const findNode = (nodes: EvidenceTreeNode[]): EvidenceTreeNode | undefined => {
      for (const node of nodes) {
        if (node.id === selectedTreeId) return node;
        if (node.children) {
          const nested = findNode(node.children);
          if (nested) return nested;
        }
      }
      return undefined;
    };
    const matched = findNode(SYNTHETIC_TREE);
    return new Set(matched ? collectNodeIds(matched) : []);
  }, [selectedTreeId]);

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SYNTHETIC_FILES.filter((file) => {
      if (nodeScopeIds && !nodeScopeIds.has(file.treeNodeId)) return false;
      if (onlyDeleted && file.allocation !== 'Deleted (Metadata)') return false;
      if (!query) return true;
      return (
        file.name.toLowerCase().includes(query) ||
        file.path.toLowerCase().includes(query) ||
        file.category.toLowerCase().includes(query)
      );
    });
  }, [nodeScopeIds, onlyDeleted, searchQuery]);

  const activeRecord =
    filteredFiles.find((f) => f.recordId === selectedRecordId) ?? filteredFiles[0];

  function renderTree(nodes: EvidenceTreeNode[], depth = 0) {
    return (
      <ul className={depth === 0 ? 'tree-root' : 'tree-branch'}>
        {nodes.map((node) => {
          const active = selectedTreeId === node.id;
          return (
            <li key={node.id}>
              <button
                type="button"
                className={`tree-node-btn ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setSelectedTreeId(node.id)}
              >
                <span className="tree-node-label">{node.label}</span>
                <span className="tree-node-meta">{node.meta}</span>
              </button>
              {node.children && node.children.length > 0 && renderTree(node.children, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M04–M06 · Planned Three-Pane Forensic Analysis</p>
          <h1>Analysis workspace</h1>
          <p className="muted-copy">
            Evidence tree, bounded paged artifact table, and provenance inspector separating
            observations from automated inferences.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Analysis workspace"
        />
      </header>

      <SyntheticBanner
        moduleCode="M04–M06"
        phaseNote="Real TSK partition/filesystem adapters and paged SQLite FTS5 queries are planned for Phase 3–4."
      />

      {viewState === 'loading' && (
        <LoadingState
          title="Querying paged filesystem index"
          detail="Simulating bounded 100-row query over synthetic MBR and E01 partitions."
          rows={5}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Filesystem parser adapter returned non-zero status"
          detail="Simulated adapter error: partition offset LBA 0 does not contain a recognized filesystem header."
          errorCode="E_TSK_OFFSET_INVALID"
          remediation="Inspect partition table boundaries (e.g., LBA 2048) in the Hex Viewer or review raw stderr diagnostics."
          onRetry={() => setViewState('populated')}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No filesystem records indexed yet"
          detail="Select an evidence source and run a read-only partition/filesystem ingest job to populate entries."
          actionLabel="Restore synthetic records"
          onAction={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <div className="three-pane-grid">
          <section className="panel pane-tree" aria-labelledby="tree-pane-heading">
            <div className="pane-head">
              <h2 id="tree-pane-heading">Evidence tree</h2>
              <button
                type="button"
                className={`btn-ghost btn-xs ${selectedTreeId === 'all' ? 'is-active' : ''}`}
                aria-pressed={selectedTreeId === 'all'}
                onClick={() => setSelectedTreeId('all')}
              >
                All ({SYNTHETIC_FILES.length})
              </button>
            </div>
            {renderTree(SYNTHETIC_TREE)}
          </section>

          <section className="panel pane-table" aria-labelledby="table-pane-heading">
            <div className="pane-head">
              <h2 id="table-pane-heading">Entries ({filteredFiles.length})</h2>
              <div className="filter-bar">
                <label className="sr-only" htmlFor="analysis-search">
                  Filter files by name, path, or category
                </label>
                <input
                  id="analysis-search"
                  type="search"
                  className="text-input"
                  placeholder="Filter name, path, or category…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={onlyDeleted}
                    onChange={(e) => setOnlyDeleted(e.target.checked)}
                  />
                  <span>Deleted only</span>
                </label>
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <EmptyState
                title="No matching synthetic entries"
                detail="Adjust your tree selection, search filter, or deleted-only toggle."
                actionLabel="Reset filters"
                onAction={() => {
                  setSelectedTreeId('all');
                  setSearchQuery('');
                  setOnlyDeleted(false);
                }}
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table data-table-compact">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Allocation</th>
                      <th scope="col">Size</th>
                      <th scope="col">Modified (UTC)</th>
                      <th scope="col">Signature</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFiles.map((file) => {
                      const isSelected = file.recordId === activeRecord?.recordId;
                      return (
                        <tr
                          key={file.recordId}
                          className={isSelected ? 'is-selected' : undefined}
                        >
                          <td>
                            <button
                              type="button"
                              className="table-select-btn"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedRecordId(file.recordId)}
                            >
                              <span className="mono">{file.name}</span>
                            </button>
                            <div className="muted-copy mono">{file.path}</div>
                          </td>
                          <td>
                            <StatusBadge
                              tone={file.allocation === 'Allocated' ? 'verified' : 'warning'}
                              label={file.allocation}
                            />
                          </td>
                          <td className="mono">{file.sizeBytes.toLocaleString()} B</td>
                          <td className="mono">{file.modifiedUtc ?? 'Unresolved'}</td>
                          <td>
                            <StatusBadge
                              tone={
                                file.signatureMatch === 'Match'
                                  ? 'verified'
                                  : file.signatureMatch === 'Mismatch'
                                    ? 'error'
                                    : 'warning'
                              }
                              label={file.signatureMatch}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <aside className="panel pane-inspector" aria-labelledby="inspector-pane-heading">
            <div className="pane-head">
              <h2 id="inspector-pane-heading">Provenance inspector</h2>
              {activeRecord && (
                <StatusBadge
                  tone={activeRecord.epistemicKind === 'observation' ? 'observation' : 'inference'}
                  label={
                    activeRecord.epistemicKind === 'observation'
                      ? 'Observed Record'
                      : 'Rule / Metadata Inference'
                  }
                />
              )}
            </div>

            {activeRecord ? (
              <dl className="meta-dl">
                <div>
                  <dt>Record ID</dt>
                  <dd className="mono">{activeRecord.recordId}</dd>
                </div>
                <div>
                  <dt>Byte offset / LBA</dt>
                  <dd className="mono">
                    {activeRecord.byteOffset} (LBA {activeRecord.lbaStart})
                  </dd>
                </div>
                <div>
                  <dt>Raw timestamp</dt>
                  <dd className="mono">{activeRecord.modifiedRaw}</dd>
                </div>
                <div>
                  <dt>Normalized UTC</dt>
                  <dd className="mono">{activeRecord.modifiedUtc ?? 'Unresolved'}</dd>
                </div>
                <div>
                  <dt>Time-zone note</dt>
                  <dd>{activeRecord.timezoneNote}</dd>
                </div>
                <div>
                  <dt>Parser &amp; version</dt>
                  <dd className="mono">{activeRecord.parserVersion}</dd>
                </div>
                <div>
                  <dt>SHA-256</dt>
                  <dd className="mono hash-break">{activeRecord.sha256 ?? 'Unavailable'}</dd>
                </div>
                <div>
                  <dt>Record summary</dt>
                  <dd>{activeRecord.rawSummary}</dd>
                </div>
              </dl>
            ) : (
              <p className="muted-copy">No matching record to inspect.</p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
