# Academic publication and Zenodo checklist

The deposit artifact is a **source archive of the v0.1.0 research prototype**, with documentation for reproducing the synthetic-data demonstration and interpreting the recorded tests. The stabilization baseline is `2948781`. The final archive commit and SHA-256 are recorded separately with the archive. A Windows binary release has its own validation and redistribution requirements. [Validation](TESTING.md) · [Open blockers](../BLOCKERS.md)

## Approved record metadata

| Field | Value |
| --- | --- |
| Title and version | Digital Forensics Toolkit, `0.1.0` |
| Resource type | Software |
| Creator | Akash Rawat, Independent Researcher, ORCID `0009-0003-8903-3043` |
| Description | Windows x64 research prototype for an offline digital-forensics workstation. It demonstrates evidence provenance, timestamp uncertainty, filtering, and forensic workflow states with synthetic data. The live native operation checks the bundled SQLite runtime. The deposit includes source and records from development-host testing. |
| Keywords | Digital forensics, evidence provenance, research software, synthetic fixtures, reproducibility. |
| License | Apache-2.0 for cleared first-party software. Describe the artwork scope separately as recorded in `NOTICE`. |
| Publication date and DOI | Set the actual publication date and use the version-specific DOI once assigned. |
| Relationships | Add an approved source repository URL or related paper DOI if available. Use each identifier for the work it identifies. |

The [citation file](../CITATION.cff) and [Zenodo metadata](../.zenodo.json) record the approved identity and license. Add the DOI and publication date when assigned. Use the approved metadata for a manual deposit. Review the separate artwork scope in [NOTICE](../NOTICE). [Citation File Format 1.2.0 guide](https://github.com/citation-file-format/citation-file-format/blob/main/schema-guide.md) · [Zenodo record fields](https://help.zenodo.org/docs/deposit/create-new-upload/)

## Privacy and artifact review

| Item | Finding and deposit decision |
| --- | --- |
| Git history | Reachable commits contain author and committer identities, including email fields. Use a reviewed snapshot without the `.git` directory or a history bundle. Obtain consent before exposing personal metadata through a separate public repository. |
| Original research blueprint | The tracked DOCX has a populated creator field and document properties. Preserve the original locally and exclude it from the source deposit. Any separate public copy requires owner approval, metadata inspection, and content and rights review. |
| Application icon | The author's original contains a content-credentials chunk. The archive includes the pixel-identical publication copy and its Tauri variants. [Icon provenance](ICON-PROVENANCE.md) |
| Local binary and logs | The validated debug executable embeds an absolute workspace path. Development logs can include machine paths, profiles and environment details. Exclude build output, executables, MSI, symbols, raw logs, caches and browser profiles. Use the recorded test summary. |
| Investigation data and fixtures | The demo contains checked-in synthetic records and byte samples. Exclude case databases, evidence images, browser and memory captures, exported reports and downloaded fixture files. Document fixture provenance and input digests and link to pinned upstream fixtures. |
| Tracked text | A pattern-based review of the preparation baseline and reachable history found no matches for the credential formats screened. The internal progress file contains a local placeholder email and links to local artifacts. Exclude internal progress records and recheck the final snapshot and public record fields. |

The application stores theme, density and motion preferences in the WebView profile. Simulated notes and job attempts live in memory. The packaged app uses local IPC and embedded assets. The underlying Windows and WebView2 environment has a separate configuration and network boundary. [Architecture](ARCHITECTURE.md)

## Deposit checklist

### Approvals and source snapshot

- [x] Record the approved creator, affiliation, ORCID, and Apache-2.0 license. [License](../LICENSE) · [Dependency and licensing register](../DEPENDENCIES.md)
- [x] Document the author-supplied icon and generate the archived Windows assets from the publication PNG. [Icon provenance](ICON-PROVENANCE.md)
- [ ] Use the reviewed commit snapshot for the ZIP. Include `README.md`, `CITATION.cff`, `.zenodo.json`, `CHANGELOG.md`, `BLOCKERS.md`, `DEPENDENCIES.md`, `dependency-inventory.json`, `LICENSE`, `NOTICE`, `licenses/`, `.gitignore`, the npm manifests, `docs/`, `frontend/`, `backend/src-tauri/`, and `scripts/`. Include the publication PNG and selected generated icon variants.
- [ ] Review the archive contents against the privacy table. Exclude the original icon and blueprint, `AGENTS.md`, `PROGRESS.md`, repository history, dependency caches and raw test artifacts. Verify that relative links open from the extracted snapshot. Record the archive file size and SHA-256.
- [ ] Build from the extracted snapshot on Windows x64 and rerun the documented prototype checks. Distinguish the validation host and its cache state from the clean disconnected installer qualification, which remains pending. Verify the title, version and citation file against the final archive and validate CFF 1.2.0. [Test procedure](TESTING.md) · [CFF schema](https://citation-file-format.github.io/1.2.0/schema.json)

### Authorized Zenodo deposit

- [ ] After the owner authorizes deposit, create a manual **Software** draft and enter the approved fields above. The manual route supports the reviewed source ZIP without a GitHub release. Use an approved public repository URL only if one exists. [Zenodo upload guide](https://help.zenodo.org/docs/deposit/create-new-upload/)
- [ ] If the version DOI needs to appear inside the ZIP, reserve it in the authorized draft. Update `CITATION.cff`, rebuild the final ZIP, and recompute its SHA-256 before uploading. A reservation becomes a registered DOI when the record is published. [Zenodo DOI reservation](https://help.zenodo.org/docs/deposit/describe-records/reserve-doi/)
- [ ] Preview the record and check the creator order, visibility, resource type, version, license, description and linked identifiers. Verify the uploaded archive against the local SHA-256. Obtain owner approval of the final preview before publication. [Zenodo upload guide](https://help.zenodo.org/docs/deposit/create-new-upload/) · [Zenodo file management](https://help.zenodo.org/docs/deposit/manage-files/)
- [ ] After authorized publication, verify the DOI resolves, the citation matches the record, and the downloadable archive matches its checksum. Cite the version DOI for the exact artifact used. Deposit substantive file changes as a new version. [Zenodo versioning](https://help.zenodo.org/docs/deposit/manage-versions/)

### Separate gate for binaries

Release of an executable or installer requires a maintained packaging path, review of shipped components and their notice and source obligations, an artifact-specific software bill of materials (SBOM), scrubbed build paths, and reproducible checksums. Exercise installation, startup, the live runtime check, and uninstall on a clean disconnected Windows 11 x64 machine with documented privileges. Keep the existing debug executable and earlier unsigned MSI outside the source deposit. [Open blockers](../BLOCKERS.md)
