// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';
import { SYNTHETIC_HEX_WINDOWS } from '../../data/syntheticData';
import type { ViewStateMode } from '../../types/forensics';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatePreviewToolbar,
  StatusBadge,
  SyntheticBanner,
} from '../StateViews';

export function HexViewerView() {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [windowId, setWindowId] = useState<string>(SYNTHETIC_HEX_WINDOWS[0].id);
  const [jumpInput, setJumpInput] = useState<string>('0x000001C0');
  const [jumpMessage, setJumpMessage] = useState<string | null>(null);
  const [highlightedLineOffset, setHighlightedLineOffset] = useState<string>('0x000001C0');

  const activeWindow =
    SYNTHETIC_HEX_WINDOWS.find((w) => w.id === windowId) ?? SYNTHETIC_HEX_WINDOWS[0];

  function handleJumpSubmit(event: React.FormEvent) {
    event.preventDefault();
    const input = jumpInput.trim();
    if (!/^(?:0x)?[\da-f]{1,8}$/i.test(input)) {
      setJumpMessage('Enter a hexadecimal offset, such as 0x1C0.');
      return;
    }
    const offset = Number.parseInt(input, 16);
    const matchedLine = activeWindow.lines.find((line) => {
      const start = Number.parseInt(line.offset, 16);
      return start <= offset && offset < start + line.hex.length;
    });
    if (matchedLine) {
      setHighlightedLineOffset(matchedLine.offset);
      setJumpMessage(`Navigated to synthetic offset ${matchedLine.offset}.`);
    } else {
      setJumpMessage(
        `Offset ${input} is outside the displayed sample. Try ${activeWindow.lines[0].offset}.`,
      );
    }
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <p className="eyebrow">M06 · Planned Bounded Byte &amp; Signature Inspector</p>
          <h1>Hex &amp; file viewer</h1>
          <p className="muted-copy">
            Inspect selected bytes from the MBR and E01 fixtures with hex, ASCII, and annotations.
          </p>
        </div>
        <StatePreviewToolbar
          viewState={viewState}
          onChange={setViewState}
          contextLabel="Hex viewer"
        />
      </header>

      <SyntheticBanner
        moduleCode="M06"
        phaseNote="Bounded read_range IPC commands are planned for Phase 3."
      />

      {viewState === 'loading' && (
        <LoadingState
          title="Reading bounded 64 KiB byte window"
          detail="Simulating read-only range request via Rust adapter."
          rows={4}
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No byte range loaded"
          detail="Load the MBR sample to inspect its recorded byte rows."
          actionLabel="Load MBR sector sample"
          onAction={() => setViewState('populated')}
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Bounded read failed at requested offset"
          detail="Simulated E_RANGE_OUT_OF_BOUNDS: requested offset exceeds evidence image length."
          errorCode="E_RANGE_OOB"
          remediation="Enter an offset within the registered source length and retry."
          onRetry={() => setViewState('populated')}
          onReset={() => setViewState('populated')}
        />
      )}

      {viewState === 'populated' && (
        <section className="panel" aria-labelledby="hex-panel-heading">
          <div className="hex-toolbar">
            <div>
              <h2 id="hex-panel-heading">{activeWindow.sourceName}</h2>
              <p className="muted-copy">{activeWindow.signatureLabel}</p>
            </div>
            <div className="hex-controls">
              <label className="sr-only" htmlFor="hex-window-select">
                Select synthetic byte window
              </label>
              <select
                id="hex-window-select"
                className="select-input"
                value={activeWindow.id}
                onChange={(e) => {
                  const next =
                    SYNTHETIC_HEX_WINDOWS.find((w) => w.id === e.target.value) ??
                    SYNTHETIC_HEX_WINDOWS[0];
                  setWindowId(next.id);
                  setHighlightedLineOffset(next.lines[0].offset);
                  setJumpInput(next.lines[0].offset);
                  setJumpMessage(null);
                }}
              >
                {SYNTHETIC_HEX_WINDOWS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>

              <form className="jump-form" onSubmit={handleJumpSubmit}>
                <label className="sr-only" htmlFor="hex-offset-jump">
                  Jump to hex offset
                </label>
                <input
                  id="hex-offset-jump"
                  type="text"
                  className="text-input mono"
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value)}
                  placeholder="0x000001C0"
                />
                <button type="submit" className="btn-secondary btn-sm">
                  Jump
                </button>
              </form>
            </div>
          </div>

          <div className="hex-meta-strip">
            <StatusBadge tone="planned" label="Selected fixture bytes" />
            <span className="mono-chip">
              Start: 0x{activeWindow.startOffset.toString(16).padStart(8, '0').toUpperCase()}
            </span>
            {jumpMessage && (
              <span className="muted-copy" role="status" aria-live="polite">
                {jumpMessage}
              </span>
            )}
          </div>

          <div className="table-wrap">
            <table className="hex-table" aria-label="Hexadecimal and ASCII byte view">
              <thead>
                <tr>
                  <th scope="col">Offset</th>
                  <th scope="col">Hex Bytes (00–0F)</th>
                  <th scope="col">ASCII</th>
                  <th scope="col">Annotation</th>
                </tr>
              </thead>
              <tbody>
                {activeWindow.lines.map((line) => {
                  const isHighlighted = line.offset === highlightedLineOffset;
                  return (
                    <tr
                      key={line.offset}
                      className={isHighlighted ? 'is-selected' : undefined}
                    >
                      <td className="mono">{line.offset}</td>
                      <td className="mono hex-bytes">
                        {line.hex.slice(0, 8).join(' ')}
                        <span className="hex-gap" aria-hidden="true">
                          {'  '}
                        </span>
                        {line.hex.slice(8).join(' ')}
                      </td>
                      <td className="mono">{line.hex.map((hex) => {
                        const byte = Number.parseInt(hex, 16);
                        return byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : '.';
                      }).join('')}</td>
                      <td className="muted-copy">{line.annotation ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
