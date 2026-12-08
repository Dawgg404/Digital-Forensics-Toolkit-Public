// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  SYNTHETIC_BROWSER_ARTIFACTS,
  SYNTHETIC_EVIDENCE,
  SYNTHETIC_FILES,
  SYNTHETIC_HEX_WINDOWS,
  SYNTHETIC_TIMELINE,
  SYNTHETIC_TREE,
  SYNTHETIC_WINDOWS_ARTIFACTS,
} from '../frontend/src/data/syntheticData.ts';

test('MBR samples and digests match the partition-only fixture recipe', () => {
  const [source] = SYNTHETIC_EVIDENCE;
  const [sample] = SYNTHETIC_HEX_WINDOWS;
  const expected = Buffer.alloc(4 * 1024 * 1024);
  expected[450] = 0x07;
  expected.writeUInt32LE(2048, 454);
  expected.writeUInt32LE(2048, 458);
  expected.writeUInt16BE(0x55aa, 510);

  assert.equal(source.sizeBytes, expected.length);
  assert.equal(source.sha256, createHash('sha256').update(expected).digest('hex'));
  assert.equal(source.md5Legacy, createHash('md5').update(expected).digest('hex'));
  for (const row of sample.lines) {
    const offset = Number.parseInt(row.offset, 16);
    assert.deepEqual(Buffer.from(row.hex.join(''), 'hex'), expected.subarray(offset, offset + 16));
  }
  assert.equal(SYNTHETIC_TREE.find((node) => node.id === 'root-evd-1').children[0].children, undefined);
});

test('single-segment E01 distinguishes container size, decoded media, and payload location', () => {
  const [, source] = SYNTHETIC_EVIDENCE;
  const [, sample] = SYNTHETIC_HEX_WINDOWS;
  const [file] = SYNTHETIC_FILES;
  const payload = Buffer.from('fixture\n');

  assert.equal(source.sourceType, 'Single-segment E01');
  assert.equal(source.sizeBytes, 39_238);
  assert.equal(source.mediaSizeBytes, 17_826_304);
  assert.equal(file.sizeBytes, payload.length);
  assert.equal(file.sha256, createHash('sha256').update(payload).digest('hex'));
  assert.equal(sample.startOffset, 0x10c800);
  assert.equal(Number.parseInt(file.byteOffset, 16), sample.startOffset);
  assert.equal(file.lbaStart * source.sectorSize, sample.startOffset);
  assert.deepEqual(Buffer.from(sample.lines[0].hex.slice(0, payload.length).join(''), 'hex'), payload);
  assert.equal(file.modifiedRaw, '2026-08-13 18:27:56 (FAT local)');
  assert.equal(file.modifiedUtc, null);
});

test('illustrative records have coherent offsets and no claimed digests', () => {
  const mockSource = SYNTHETIC_EVIDENCE.find((source) => source.evidenceId === 'EVD-SYN-003');
  const nodeIds = new Set(SYNTHETIC_TREE.flatMap(function nodeAndDescendants(node) {
    return [node.id, ...(node.children ?? []).flatMap(nodeAndDescendants)];
  }));

  assert.equal(mockSource.sha256, null);
  for (const file of SYNTHETIC_FILES) {
    assert.ok(nodeIds.has(file.treeNodeId), file.treeNodeId);
    assert.equal(Number.parseInt(file.byteOffset, 16), file.lbaStart * mockSource.sectorSize);
    if (file.treeNodeId !== 'folder-e01-root') assert.equal(file.sha256, null);
  }
  for (const artifact of [...SYNTHETIC_WINDOWS_ARTIFACTS, ...SYNTHETIC_BROWSER_ARTIFACTS]) {
    assert.ok(artifact.locator.startsWith(mockSource.evidenceId));
  }
});

test('timeline preserves source precision and leaves unresolved FAT time out of UTC', () => {
  const [evtx, , download, inference, examiner] = SYNTHETIC_TIMELINE;
  const webkitMicroseconds = BigInt(download.rawTimestamp.split(' ')[0]);
  const unixMilliseconds = webkitMicroseconds / 1_000n - 11_644_473_600_000n;
  const elapsedMilliseconds = Date.parse(inference.utcTimestamp) - Date.parse(download.utcTimestamp);

  assert.equal(evtx.utcTimestamp, '2026-12-06T08:40:03.112Z');
  assert.equal(Number(unixMilliseconds), Date.parse(download.utcTimestamp));
  assert.equal(inference.utcTimestamp, '2026-12-06T08:50:12.400Z');
  assert.equal(elapsedMilliseconds, 32_400);
  assert.equal(examiner.utcTimestamp, null);
  assert.equal(examiner.rawTimestamp, SYNTHETIC_FILES[0].modifiedRaw);
});
