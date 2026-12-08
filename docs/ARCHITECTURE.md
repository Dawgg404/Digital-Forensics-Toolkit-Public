# Application architecture

## Research scope and implementation status

The prototype evaluates a desktop integration and interaction model for an offline forensic workstation. Its research design links findings to source identity, preserves raw values alongside normalized values, and separates observations, inferences, and examiner notes. The longer-term test design uses synthetic and independently documented fixtures to qualify format support before investigations rely on it. [Validation protocol](TESTING.md)

## Implemented foundation

`frontend/` contains the React and TypeScript interface. Vite writes assets to `frontend/dist/` for Tauri to embed in the standalone executable. `backend/src-tauri/` owns the WebView2 window, command registration and native operations. The Tauri build uses an explicit Windows x64 target guard, and the development server binds only to loopback.

| Interface | Inputs | Output and boundary |
| --- | --- | --- |
| `desktop_status` | No parameters | Returns the app version, platform, architecture and SQLite version. Rust opens an in-memory SQLite connection and runs `SELECT sqlite_version()` on a blocking worker. The command returns a sanitized error on failure. |

The packaged UI loads embedded assets under a restrictive Content Security Policy. The build declares the custom command and grants its permission only to the local `main` window. The renderer has no raw storage, shell, HTTP client or filesystem plugin. Keep future commands narrowly typed and validate all renderer input in Rust. The prototype opens no case or evidence database and creates no persistent forensic records.

### Data flow and storage

1. Vite compiles the React and TypeScript renderer. The Tauri executable serves the resulting HTML, JavaScript and CSS from its embedded assets inside WebView2.
2. The renderer imports its demonstration records from `frontend/src/data/syntheticData.ts`. Search, filters, hex navigation, timeline counts, and previews operate on these local records. Custody hashes and the NTFS scenario illustrate planned workflows. The RAW and E01 reference bytes mirror the fixture checks described in the validation record.
3. The runtime button invokes `desktop_status`, which uses a blocking Rust task for the SQLite query and returns a typed status payload. The in-memory connection is separate from the planned per-case store.
4. Theme, density and motion preferences use WebView local storage. Simulated jobs, report preview state and examiner notes are held in renderer memory. The prototype requires no account and contains no application telemetry client. Windows and WebView2 have their own settings and lifecycle.

The fixture and feasibility scripts under `scripts/` are development tools outside the renderer and IPC path. They exercise bounded worker execution, synthetic image reads, packaging inspection, and the standalone PDF probe. Their results establish the behaviors recorded for those inputs and tools. [Test scope and limitations](TESTING.md)

## Planned application modules

| Module | Responsibility and durable outputs |
| --- | --- |
| Desktop renderer | Present navigation, evidence and artifact views, provenance, progress and explicit errors. Request paged results and bounded byte ranges through typed commands. |
| Rust application core | Own path policy, case lifecycle, workflow orchestration, cancellation, scheduling and audit events. Return stable logical IDs and status values across IPC. |
| Case store | Store transactional case metadata and indexes in SQLite. Keep originals, working copies, derived blobs and exports in separate directories. |
| Acquisition | Open authorized sources read-only and stream to approved destinations. Any elevated helper needs a separately reviewed scope. |
| Engine adapters | Run pinned external workers with validated arguments, isolated state and bounded runtime and output. Preserve original output, worker version and error context. |
| Normalization | Convert records to versioned artifacts and events with raw values, source locators, precision and conversion basis. Track parser/mapping versions and retry attempts. |
| Reporting | Freeze a case snapshot, render escaped local output and record options, limitations, evidence references and a hash manifest. |

Store each case in its own SQLite database. Design versioned migrations for cases, evidence, custody and audit events, job attempts, artifacts, timelines, findings and report snapshots. Enable foreign keys on each connection. Choose indexes and search features after measuring confirmed query shapes. Preserve transaction boundaries between writes and their audit events. Design recovery around SQLite journals and explicit file manifests so interrupted jobs never appear complete. The case schema and migrations belong to the evidence phase.

## Engineering decisions

- Use Tauri's Windows-native WebView2 host and an embedded frontend build. This makes the application executable independent of Node.js and a running development server.
- Compile SQLite through `rusqlite`'s bundled feature. This gives the Windows binary a pinned engine and removes a separate SQLite install or operating-system DLL dependency.
- Keep the root npm manifest as the entry point for both Vite and Tauri. `npm run tauri` sets `TAURI_FRONTEND_PATH` to the repository root so Tauri finds the npm hooks, and `TAURI_APP_PATH` to `backend/src-tauri/`. Both variables are scoped to the Tauri child process and its subprocesses.
- Use a per-process cache and scratch location on E:, one Cargo build job, and reduced development symbols. Keep frontend dependencies limited to used libraries.
- Configure NSIS with the WebView2 offline installer option for packaging trials. Native executable verification and disconnected installation are separate tests.
