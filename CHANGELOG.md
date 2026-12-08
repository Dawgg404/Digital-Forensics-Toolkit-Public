# Changelog

## 0.1.0 Academic source archive

- Recorded approved software citation and deposit metadata, applied Apache-2.0 to cleared first-party source, and added the source distribution notice.
- Replaced the Windows app icon with the owner-supplied AI-generated design. Added the metadata-clean publication PNG, Tauri-generated variants, and icon provenance.

## 0.1.0 Academic publication preparation

- Added the project README, draft software citation metadata, and a source-only Zenodo publication checklist. Expanded the research scope, architecture, validation results, limitations, dependency review, and planned dashboard modes.

## 0.1.0 Prototype stabilization

- Corrected the RAW and single-segment E01 fixture metadata, legacy digests, and byte samples. Grouped the illustrative NTFS records under their own synthetic source and kept the FAT timestamp in its original local form.
- Kept the analysis inspector within the filtered results, synchronized the timeline chart with its event filter, and fixed hex jumps to bytes inside displayed rows.
- Standardized the synthetic-data notice across all eight views. Clarified hash and report previews and kept simulated retries scoped to the original job.

## 0.1.0 Development foundation

### Added

- Windows x64 Tauri shell with a local React interface and a typed runtime check.
- Bundled SQLite reachability check and Rust test for the native status payload.
- Locked Rust and JavaScript dependencies, project documentation and an automated desktop smoke check.
- Automated raw-image fixture check and recorded synthetic RAW and E01 feasibility results.

### Changed

- Moved the React interface to `frontend/` and Tauri to `backend/src-tauri/`. The root npm commands continue to run the frontend and native builds.

### Verified

- Embedded Windows x64 executable, frontend type checking, Rust unit test, and native UI-to-Rust SQLite check on the development host.
- Bounded RAW fixture process and planned early case export and basic disk findings report gates.
- WiX MSI prototype with an embedded Microsoft-signed WebView2 runtime, one segmented E01 fixture and missing-segment validation coverage, a relocated Python worker probe, and a network-disabled WebView2 PDF export probe.

### Scope

The development foundation exposes the runtime check. The WiX prototype awaits clean disconnected installation testing. Evidence ingestion, analysis and report integration are planned in [ROADMAP.md](docs/ROADMAP.md).
