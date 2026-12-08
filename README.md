# Digital Forensics Toolkit v0.1.0

Digital Forensics Toolkit is a Windows x64 research prototype for examining how an offline digital-forensics workstation could preserve evidence provenance, display uncertainty, and support reproducible analysis. This version provides an interactive desktop with synthetic records and a live Rust/SQLite runtime check. It is suitable for reviewing the workstation design and reproducing the documented prototype checks.

> **Synthetic prototype data.** Case records and forensic actions use synthetic data. The prototype opens no evidence sources, runs no forensic workers, and writes no reports.

## Research objectives

1. Test whether an embedded Windows desktop can run its interface and query a pinned local SQLite engine without a development server.
2. Demonstrate how an examiner could trace a finding to its evidence identifier, original timestamp, normalization basis, tool version, and byte offset or record locator.
3. Establish a validation method that measures agreement with known ground truth, handles incomplete inputs explicitly, and preserves source bytes. Format-specific accuracy, throughput, and resource targets belong to future validation.

## What v0.1.0 provides

| Status | Functionality |
| --- | --- |
| Implemented | Windows x64 Tauri shell, embedded React interface, eight navigable views, interactive filters and byte-sample navigation, local theme/density/motion preferences, and a live Rust IPC query against in-memory SQLite. |
| Simulated | Evidence and custody register, filesystem and hex views, Windows/browser/memory/network artifacts, timeline and examiner notes, job progress/cancellation/retry, hash-check preview, and report/redaction preview. Controls act on synthetic records. Some labels and sample bytes mirror independently checked fixtures. |
| Verified separately | Development-host fixture trials for RAW and E01, bounded worker behavior, portable Python, standalone PDF export, and inspection of an earlier unsigned MSI. These checks were run outside the application workflow. |
| Planned | Evidence registration and acquisition, persistent case storage and custody, production forensic adapters, complete E01 segment validation, verified reports and exports, clean-host installer qualification, and Beginner, Intermediate and Advanced dashboard modes. |

See the [architecture](docs/ARCHITECTURE.md), [validation results](docs/TESTING.md), and [roadmap](docs/ROADMAP.md).

## Build and run from source

Use Windows 11 x64, a compatible WebView2 Runtime, Node.js and npm, Rust with the `x86_64-pc-windows-msvc` target, and Visual Studio Build Tools with the C++ toolchain and Windows SDK. The verified host used Node.js 24.15.0, npm 11.12.1, Rust/Cargo 1.100.1, MSVC Build Tools 17.14.45, and Windows SDK 10.0.26100.0. WebView2 is required to run the Windows executable. [Dependency and runtime details](DEPENDENCIES.md)

From the repository root, the following PowerShell commands keep dependency caches and scratch files under the workspace. The initial cache fill requires access to the package registries. Place the workspace on a drive with sufficient free space.

```powershell
$toolkitCache = Join-Path (Get-Location) '.phase0-cache'
$env:CARGO_HOME = Join-Path $toolkitCache 'cargo'
$env:npm_config_cache = Join-Path $toolkitCache 'npm'
$env:TEMP = $env:TMP = Join-Path $toolkitCache 'tmp'
$env:CARGO_BUILD_JOBS = '1'
New-Item -ItemType Directory -Path $env:TEMP -Force | Out-Null

npm ci
cargo fetch --manifest-path backend/src-tauri/Cargo.toml --locked --target x86_64-pc-windows-msvc
$env:CARGO_NET_OFFLINE = 'true'
npm run tauri build -- --debug --no-bundle -- --locked
```

Run `backend/src-tauri/target/debug/digital-forensics-toolkit.exe` and select **Check runtime** on the overview. The development-host smoke test returned `windows`, `x86_64`, and SQLite `3.54.1`. `npm run dev` serves the renderer on loopback for reviewing the synthetic views in a browser. The live runtime check requires the Tauri desktop window.

## Validation and limitations

The stabilized prototype passed the production frontend build, four fixture regression tests, one Rust unit test, and seven interaction scenarios each in Edge and the packaged WebView2 app. The native smoke check exercised real IPC. Separate RAW and E01 fixture checks preserved the inputs' SHA-256 hashes. The split E01 trial also found that the underlying reader could report success with a segment missing, which leaves production completeness validation open. [Methods and results](docs/TESTING.md)

The results cover a development host and a small fixture set. Held-out accuracy and performance measurements, case/report acceptance tests, and a clean disconnected Windows install and uninstall are pending. [Open limitations](BLOCKERS.md)

## Citation and publication status

Akash Rawat, Independent Researcher, is the author of v0.1.0. Citation metadata includes ORCID `0009-0003-8903-3043`. The cleared first-party software is available under Apache-2.0. The application artwork has its own attribution and scope. [Citation metadata](CITATION.cff) · [License](LICENSE) · [Notice](NOTICE) · [Zenodo checklist](docs/PUBLICATION.md)
