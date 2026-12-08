# Application icon provenance

Akash Rawat supplied the AI-generated `app-icon.png` for integration and inclusion in the v0.1.0 source archive. The original is a 1254 × 1254 RGBA PNG with SHA-256 `3be29906d81114bc11525416c0a37751f618f2ed3b178b28ff678089b2b0cc0b`. The original remains local. The generation model, prompt, and date are unrecorded here.

The [archived source PNG](../backend/src-tauri/icons/app-icon-source.png) preserves the original pixels and transparency. Its `caBX` content-credentials chunk was removed for publication. Decoded RGBA equality was verified against the original. The archive relies on this provenance record for attribution. The published source PNG has SHA-256 `bcea89b435ac042b724c2a1571c0b2f8a0db5c5bcffb241d61a7392bf2b6583f`. The separate artwork scope is recorded in [NOTICE](../NOTICE).

## Tauri generation

The locked Tauri CLI 2.13.0 generated the icon variants from the archived source PNG. The Windows bundle continues to consume `backend/src-tauri/icons/icon.ico`. The checked-in PNG variants are `32x32.png`, `64x64.png`, `128x128.png`, `128x128@2x.png`, and `icon.png`. The Windows ICO SHA-256 is `8e6ca391cad30863ba4114fd133b22fa2d84a31303e0a76fa9296fbd8d0cd1ce`. The CLI also generated macOS and mobile assets in the local staging directory. The archived variants target this project's Windows release. [Tauri app icon guidance](https://v2.tauri.app/develop/icons/)

Regenerate from the repository root and copy the Windows ICO and listed PNG variants from the output directory into `backend/src-tauri/icons/`.

```powershell
$iconOutput = New-Item -ItemType Directory -Force '.phase0-cache/icon-generation'
npm run tauri -- icon backend/src-tauri/icons/app-icon-source.png --output $iconOutput.FullName
```
