# Development roadmap

The owner phase numbers describe implementation order. The W0–W7 codes identify the corresponding feasibility and release work packages in the research blueprint. Advancement depends on the exit checks and on any prerequisite that the next phase needs. A prototype milestone and release qualification have separate evidence requirements.

| Phase | Blueprint | Scope and dependencies | Exit evidence |
| --- | --- | --- | --- |
| 0 Foundation | W0 | Inspect the workspace and toolchain. Initialize Git, build and launch Tauri, configure React and TypeScript, integrate SQLite, and establish automated checks. Track engine, packaging and PDF feasibility. | Clean frontend and Rust builds, native window, real renderer-to-Rust SQLite check, automated tests, dependency register, and open feasibility items recorded with impact. |
| 1 Application framework | W1 foundation | Depends on Phase 0. Build the dashboard, navigation, local settings, light and dark themes, reusable components, reduced-motion transitions, background work status, logging and error handling. | Settings survive restart. Navigation and keyboard use work. Test job states, cancellation and user-visible failures with synthetic operations. |
| 2 Evidence management | W1 | Depends on Phase 1 IPC and job boundaries. Build case migrations, evidence inventory, notes, custody, audit history, import and integrity verification. Add a minimal report shell and synthetic-case export (`W1-RPT-01`). | Import and reopen a synthetic case, verify source bytes and hashes, test audit verification and failure recovery, and demonstrate source and destination separation. Export the reopened case with a verifiable manifest and resolvable evidence references (`W1-AT-RPT-01`). |
| 3 Core forensic utilities | W1/W3 | Depends on Phase 2 evidence identity. Build streaming MD5, SHA-1, SHA-256 and SHA-512, duplicate matching, metadata, file signatures, hex inspection and search. | Known hash vectors, exact bytes and offsets, bounded reads, correctly labeled legacy hashes, Unicode search and invalid input tests. |
| 4 Disk forensics | W2/W3 | Depends on Phase 2–3 provenance and verified format adapters. Cover supported device and image types, read-only enumeration and access, RAW acquisition, E01 interoperability, partitions, file systems, deleted files, carving and supported health data. Populate the report shell with basic disk findings (`W3-RPT-01`). | Ground-truth images yield correct offsets and bytes. Verify error and cancellation cases and capture large-image resource measurements. A basic findings report links each reported result to its evidence, source locator and tool version (`W3-AT-RPT-01`). Physical acquisition requires authorization and safeguards. |
| 5 Windows forensics | W4 | Depends on Phase 2 provenance and phase-specific adapter clearance. Validate Registry, USB, EVTX, Prefetch, LNK, Jump Lists, Recycle Bin, execution artifacts and browser history/downloads. | Seeded Windows and browser fixtures yield expected data, including WAL-backed records, raw and normalized times, stable locators and clear unsupported states. |
| 6 Additional forensic modules | W5/W6 | Depends on provenance and normalized artifacts. Add supported offline RAM and PCAP analysis, timeline, cross-artifact correlation and documented steganography indicators. | Known processes, frames and events match fixtures. Test missing symbols, truncation, timestamp ambiguity and explainable correlation. Hold modules whose distribution prerequisites are unresolved. |
| 7 Forensic reporting | W6 | Extends the case export and basic findings report. Add full HTML/PDF and CSV/JSON reporting, timeline presentation, redaction and verification manifests with methods, limitations, custody and source locations. | Frozen case and settings reproduce equivalent normalized findings. Every finding resolves to a source, redaction is checked, and exports verify against a manifest. |
| 8 Validation and optimization | W7 | Depends on completed modules for the advertised support matrix. Test accuracy, robustness, resource use, security and recovery, and benchmark against independent evidence. | Ground-truth and held-out suites pass the published acceptance criteria. Record versions, sample sizes, failures and measured throughput, working set and disk use. |
| 9 Release engineering | W7 | Depends on qualification of advertised modules. Package software, notices, licensed engines, SBOM, and user and release documentation. | Clean Windows x64 install and uninstall while disconnected, reproducible release checksums, redistribution clearance, and no open release-blocking integrity defects. |

## Feasibility carried into the release gates

The blueprint's W0 also calls for a clean disconnected install, TSK/libewf and Python/.NET worker trials, an offline PDF trial, a fixture corpus, and approval of the licensing and support matrix. Keep these visible in [BLOCKERS.md](../BLOCKERS.md). Engine-specific work and claims depend on the matching trial. Do not advance a dependent task while its prerequisite is open.

Initial support targets Windows 11 x64. RAW/DD, segmented E01, NTFS/FAT32/exFAT, Windows artifacts, browser profiles, supported RAM dumps, and PCAP/PCAPNG enter the published support matrix only after format-specific validation. The blueprint's disk MVP follows validated case, integrity, acquisition and disk analysis work. Live capture, credential recovery, kernel drivers and physical device repair are outside the initial release.

The disk MVP requires both `W1-AT-RPT-01` and `W3-AT-RPT-01`. Their planned fixtures and pass criteria are in [TESTING.md](TESTING.md#early-reporting-acceptance).

## Future dashboard modes

These proposed modes belong to future dashboard research. Each would present the same case, evidence permissions and provenance at a different level of detail. Theme, density and motion are the presentation preferences available in v0.1.0.

| Proposed mode | Intended workflow | Planned evaluation |
| --- | --- | --- |
| Beginner | Guide learners through evidence inventory, the meaning of each status, and the path from a result to its source. Provide definitions and explicit guidance for partial or unsupported results. | Check whether first-time users can identify the evidence source, locate its recorded digest, and explain the limits of a finding on a synthetic case. |
| Intermediate | Provide a case-oriented workspace with filtering, an evidence tree, a provenance inspector, and task status for trained users. | Measure task completion and filtering errors when users trace a finding or review a failed job on the same synthetic case. |
| Advanced | Surface raw offsets and timestamps, parser versions, diagnostic output, and provenance and manifest details for reviewers who need to reproduce results. | Check whether a reviewer can reproduce a source lookup and explain a timestamp or parser disagreement from the displayed records. |

Mode changes would affect presentation. The planned acceptance checks would verify consistent source identifiers, uncertainty, permission checks, and evidence write boundaries in all modes.
