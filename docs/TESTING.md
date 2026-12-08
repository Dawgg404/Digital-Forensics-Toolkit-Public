# Testing and forensic validation

## Foundation checks

Run the following checks from the repository root after the lockfile dependencies are available. Record the source revision, dependency and tool versions, operating system, test inputs, exact commands, outcomes, and any deviations.

| Check | Expected result |
| --- | --- |
| `npm run build` | TypeScript type checks and Vite emits local assets into `frontend/dist`. |
| `cargo fmt --manifest-path backend/src-tauri/Cargo.toml -- --check` | Rust source matches the formatter. |
| `cargo test --manifest-path backend/src-tauri/Cargo.toml --locked --offline --features custom-protocol` | The bundled SQLite query returns the same version as the native bindings and the command reports Windows x64. |
| `npm run tauri build -- --debug --no-bundle -- --locked` | The executable under `backend/src-tauri/target/debug` embeds the frontend and needs no separate Vite server. |
| `powershell -NoProfile -File scripts/Test-DesktopSmoke.ps1` | Windows UI Automation finds the app window and React button, invokes the real IPC command, and observes Windows x64 and the SQLite version. |
| `powershell -NoProfile -File scripts/Test-BoundedWorker.ps1` | A controlled worker round-trips structured arguments, preserves a nonzero exit, fails on either output limit or a deadline, and exits with its owned descendants even when the direct parent exits first. |

The desktop smoke test checks that no Vite server is listening on its configured port. It uses a fresh WebView2 profile on E: and sets a local proxy address without a listening service for proxy-respecting WebView traffic. The test exercises embedded assets and native IPC while preserving host network settings. Clean-machine installation and system-level network isolation require separate tests. Add `-KeepOpen` to leave the successful desktop demonstration on screen.

On 7 December 2026 these foundation checks passed. Rust reported one passing test. Windows UI Automation observed the native window and the result from the real IPC command, including SQLite 3.54.1.

## Prototype stabilization checks

Run `node --test scripts/Test-PrototypeFixtures.mjs` with the project's Node 24 toolchain. It checks the partition-only RAW bytes and digests against the generator recipe, the recorded E01 container and payload metadata, illustrative NTFS provenance, and timeline timestamp conversion and precision.

With `npm run build` output served on loopback, exercise the following in the rendered prototype:

- Confirm that all eight views display the same synthetic-data notice and the overview identifies the live runtime check.
- In Analysis, combine a parent-tree selection with case-insensitive text search and the deleted-only toggle. Check that the inspector clears for zero matches, a partition-only RAW selection returns zero, and Reset filters restores all five files.
- In Timeline, check that the chart and table agree for All, Observed, Rule Inference and Examiner. The raw FAT local time belongs in the unresolved-UTC bucket.
- In Hex Viewer, jump to a byte within a displayed row, reject an invalid or undisplayed offset, and check that the E01 sample begins at decoded-media byte `0x0010C800`.
- Preview a known hash and select the illustrative NTFS source. Confirm that the first action shows a recorded digest and the illustrative source has no digest. Verify that the report redaction toggle clears the previous preview and a new preview reflects the current choice.
- Cancel and retry synthetic jobs. Confirm that retry starts with an empty error count, leaves the prior attempt intact, and numbers attempts independently for two jobs with the same task name.

### Recorded v0.1.0 results

The stabilization run used source commit `2948781` on 9 December 2026, on a Windows 11 x64 development host with Node.js 24.15.0, npm 11.12.1 and Rust/Cargo 1.100.1. The desktop runtime used the host's WebView2 and bundled SQLite 3.54.1. [Development dependencies](../DEPENDENCIES.md)

| Check | Observed result | What it establishes |
| --- | --- | --- |
| Frontend production build | TypeScript and Vite passed. | The pinned setup produced embedded UI assets. |
| `node --test scripts/Test-PrototypeFixtures.mjs` | 4 passed, 0 failed. | The in-tree checks cover RAW byte samples and digests, recorded E01 metadata, synthetic record offsets, and timeline conversions. |
| Locked offline Tauri debug build and Rust checks | Native executable built. Formatting passed. 1 Rust test passed, 0 failed. | The development host compiled the app and verified a real in-memory SQLite query. |
| Native Windows smoke | Completed without Vite. The renderer called Rust and displayed Windows x64 and SQLite 3.54.1. | The host exercised embedded assets and native IPC with its existing WebView2 installation. |
| Interaction review | 7 scenarios passed in headless Edge over loopback and 7 in packaged WebView2. | The scenarios covered the common notice, filters, timeline counts, hex navigation, and selected hash, report and job preview behavior. The interaction harness was local. The preceding procedure describes the scenarios for independent review. |
| Independent comparison with cached fixture inputs | RAW and E01 input digests were unchanged. Sizes, hashes and every displayed hex row matched their reference input or decoded media. | The illustrated values match the two pinned inputs. The result supplies no broader format coverage. |

The historical debug executable was 13,390,848 bytes with SHA-256 `6a38414ce645e00fdcc0e13c8694eb125563b9cd54a3ef57cd7b5d3643a5e945`. This identifies the tested file. The recorded check did not assess bit-for-bit reproducibility across hosts. Clean disconnected Windows installation, system-level offline behavior and package signing remain open. [Blockers](../BLOCKERS.md)

## Fixture and benchmark protocol

Use deterministic synthetic inputs first. Record a fixture ID, creation tool and version, creation recipe, expected fields and exact hashes. Keep reference dataset versions, license and authorization alongside their manifests. Keep all sensitive and large inputs out of the repository. The Rust smoke test uses a transient SQLite database and performs no forensic examination.

| Fixture | Creation and ground truth | Result |
| --- | --- | --- |
| `synthetic-mbr` | [Test-TskRawFixture.ps1](../scripts/Test-TskRawFixture.ps1) writes a 4 MiB scratch image with one type-07 MBR entry. Expected LBAs 2048 through 4095 inclusive at 512 bytes per sector. | TSK 4.15.0 `mmls` matched the expected bounds and type. SHA-256 before and after was `01a855a9f28f8531b73dddd9baac2b6bebfed515117fcf735f7779d19f28cf92`. |
| `fat16-encase6-zlib.E01` | Public synthetic fixture from [`laenix/ewfgo` at `7b8c5f0`](https://github.com/laenix/ewfgo/blob/7b8c5f0b5dc23ee6ef33a2e663126419cfb1084a/testdata/e01/fat16-encase6-zlib.E01). The [fixture recipe](https://github.com/laenix/ewfgo/blob/7b8c5f0b5dc23ee6ef33a2e663126419cfb1084a/scripts/gen_fs_fixtures.sh) writes `fixture` followed by LF to `FIXTURE.TXT`. | TSK `img_stat` recognized EWF, `mmls` found a partition starting at LBA 2048, and `fls` and `icat` at that offset listed and extracted the expected bytes. Git blob ID matched the publisher's `fa58c078a659f933ae2b3326685766f3552ce1cd`. SHA-256 before and after was `f435137492191daecda71f75d24bbbc2672899ad2b29088c47167e16de6b20f2`. |

The single-segment E01 trial used the DLL bundled with TSK. It exercises the named FAT16 fixture only.

The follow-up measured a 39,238-byte E01 container and 17,826,304 bytes of decoded media. The eight bytes of `FIXTURE.TXT` start at decoded byte `0x0010C800` (LBA 2148 at 512 bytes per sector). Their SHA-256 is `e80b71cd14d3cbd65f4173abcbfcf01a545dbca32a72d575108b553a648cc96f`. The FAT modification time was `2026-08-13 18:27:56` local, with no established UTC conversion basis.

| Additional fixture or probe | Actual result |
| --- | --- |
| [`dfvfs` split EXT2 fixture](https://github.com/log2timeline/dfvfs/tree/4699b0cb7b5804e4176530b88b66af2e12b5f07f/test_data) | [Test-SegmentedE01.ps1](../scripts/Test-SegmentedE01.ps1) verified the pinned E01, E02 and RAW reference before and after testing. TSK 4.15.0 `img_cat` emitted the same 4,194,304 bytes through explicit paths and implicit sibling discovery, with RAW SHA-256 `a6c2f0e39afe6c6ab432ca5465349fcefe8dc944398e97b2d957d3f89dbb5d80`. An E01 copied alone failed the fixture inventory gate. The bare reader returned exit 0 and the expected bytes even with E02 absent, so output hash and exit status alone did not prove segment completeness. |
| Portable Python worker | [Test-PackagedPythonWorker.ps1](../scripts/Test-PackagedPythonWorker.ps1) verified and extracted the official amd64 archive to E:. The staged copy and its relocated copy each ran in isolated mode and returned Python 3.14.10, SQLite 3.50.4 and the expected digest for `fixture` followed by LF. No global Python install or pip package was required. |
| WiX prototype MSI | [Test-WixMsi.ps1](../scripts/Test-WixMsi.ps1) confirmed the x64 per-machine MSI metadata, application size, offline install action and embedded runtime digest against the Microsoft-signed source. Clean installation and uninstall remain separate tests. |
| Network-disabled WebView2 PDF export | [Test-WebView2Pdf.ps1](../scripts/Test-WebView2Pdf.ps1) used a Microsoft-signed SDK and existing WebView2 to export a one-page synthetic report with page networking disabled and an unused loopback proxy. pypdf 7.3.0 verified text and provenance fields. The 992 × 1403 raster passed visual inspection. The Windows renderer produced the raster before an access violation at teardown. A separate validation reopened the raster and verified the unchanged PDF hash. Integration with real case exports remains planned. |

A separate process trial compiled a C# console helper with Windows PowerShell's `Add-Type` and launched it from an E: scratch directory without a shell. Expected behavior used a five-second deadline, JSON on stdout and exit code 0 for `probe`, and stderr plus exit code 2 for invalid input. Both cases passed using the pre-existing .NET Framework 4.8.10008 / CLR 4.0.30319.42000. Portable modern .NET worker launch requires a separate trial.

For each supported format, score critical fields against an independently documented expected result. Record raw input values and timestamps, normalization rules, sample sizes, conditions, engine versions, mismatches and error outputs. Compare like-for-like operations on the same Windows host and document warm and cold cache conditions. Track hand-labeled recovery outcomes and precision and recall. Report undefined denominators as N/A.

The blueprint proposes exact critical-field agreement on deterministic golden fixtures and a target of at least 99% precision and recall per artifact family on representative held-out inputs. Report sample sizes and failures by format and operating system. These are planned acceptance targets. The prototype has no measured accuracy, precision, recall, throughput, or competitive benchmark results for deployed forensic workflows.

Exercise interrupted and repeated jobs, malformed and truncated inputs, safe export destinations, deterministic output, read-only guarantees, clock skew and time-zone ambiguity. Measure elapsed time, throughput, peak working memory and disk usage on representative fixtures. Compare with independent readers where practical and identify comparators that share an underlying engine.

Accuracy, reliability and competitive performance benchmarks are pending validated forensic modules and a held-out fixture set. Ground-truth methodology follows the blueprint and draws on [NIST Computer Forensics Tool Testing](https://www.nist.gov/programs-projects/computer-forensics-tool-testing-cftt), [NIST CFReDS](https://cfreds.nist.gov/) and [Digital Corpora](https://digitalcorpora.org/).

## Early reporting acceptance

| Requirement | Test | Planned fixture and pass criteria |
| --- | --- | --- |
| `W1-RPT-01` Report shell and synthetic-case export | `W1-AT-RPT-01` | Create and reopen one synthetic case with an evidence item and known SHA-256. Export to a separate destination. Reopen the export, verify the manifest hashes and resolve its evidence IDs and source locators to the case record and original source bytes. The input hash must remain unchanged. |
| `W3-RPT-01` Basic disk-MVP findings report | `W3-AT-RPT-01` | Analyze a golden disk or file-system fixture with a known partition or file result. Generate the report and match the finding, evidence ID, byte offset or record locator, and tool version to known ground truth. Resolve the report link to its source and check that missing provenance prevents a finding from being marked verified. |

These are planned acceptance tests. The Phase 0 spike exercises local tooling and fixture behavior. It supplies no case-export or findings-report acceptance result.
