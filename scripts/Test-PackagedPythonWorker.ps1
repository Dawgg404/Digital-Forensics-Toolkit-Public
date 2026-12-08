# SPDX-License-Identifier: Apache-2.0

param([Parameter(Mandatory)] [string]$PythonArchive)

$ErrorActionPreference = 'Stop'
$archive = (Resolve-Path -LiteralPath $PythonArchive).ProviderPath
$expectedArchiveHash = 'b553e7dac884469b40e0740bb527271c3378f700b427e0485835f1bb6424361c'
if ((Get-FileHash -LiteralPath $archive).Hash -ne $expectedArchiveHash) {
    throw 'The archive does not match the Python.org amd64 embeddable package SBOM.'
}
if (-not ('ToolkitChecks.BoundedWorker' -as [type])) {
    Add-Type -Path (Join-Path $PSScriptRoot 'BoundedWorker.cs')
}

$scratch = (New-Item -ItemType Directory -Force -Path (
    Join-Path $PSScriptRoot ('..\.phase0-cache\python-worker-tests\' + [Guid]::NewGuid())
)).FullName
$stage = Join-Path $scratch 'worker staging'
$relocated = Join-Path $scratch 'relocated worker'
Expand-Archive -LiteralPath $archive -DestinationPath $stage
foreach ($binary in 'python.exe', 'python314.dll') {
    $signature = Get-AuthenticodeSignature -LiteralPath (Join-Path $stage $binary)
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Python Software Foundation') {
        throw "Unverified Python publisher for $binary."
    }
}
if (-not (Test-Path -LiteralPath (Join-Path $stage 'LICENSE.txt') -PathType Leaf)) { throw 'Python license notice is missing.' }

[IO.File]::WriteAllText((Join-Path $stage 'probe.py'), @'
import hashlib
import json
from pathlib import Path
import sqlite3
import sys

if sys.argv[1:] != ['probe']:
    sys.exit('Expected the synthetic probe command.')
package = Path(sys.executable).parent.resolve()
with sqlite3.connect(':memory:') as connection:
    version = connection.execute('SELECT sqlite_version()').fetchone()[0]
print(json.dumps({
    'python': '.'.join(str(part) for part in sys.version_info[:3]),
    'sqlite': version,
    'isolated': bool(sys.flags.isolated),
    'contained': all(path and Path(path).resolve().is_relative_to(package) for path in sys.path),
    'digest': hashlib.sha256(b'fixture\n').hexdigest(),
}))
'@)
Copy-Item -LiteralPath $stage -Destination $relocated -Recurse

$oldHome = $env:PYTHONHOME
$oldPath = $env:PYTHONPATH
try {
    $env:PYTHONHOME = Join-Path $scratch 'absent home override'
    $env:PYTHONPATH = Join-Path $scratch 'absent module override'
    $sha256 = [Security.Cryptography.SHA256]::Create()
    try {
        $reference = [BitConverter]::ToString($sha256.ComputeHash([Text.Encoding]::ASCII.GetBytes("fixture`n"))).Replace('-', '')
    } finally {
        $sha256.Dispose()
    }
    foreach ($package in @($stage, $relocated)) {
        $python = Join-Path $package 'python.exe'
        $probe = Join-Path $package 'probe.py'
        $result = [ToolkitChecks.BoundedWorker]::Run($python, @('-I', '-B', $probe, 'probe'), $scratch, 15000, 8KB, 8KB)
        if ($result.ExitCode -ne 0 -or $result.Stderr.Length) {
            throw "Packaged worker failed with exit $($result.ExitCode). $([Text.Encoding]::UTF8.GetString($result.Stderr))"
        }
        $payload = [Text.Encoding]::UTF8.GetString($result.Stdout) | ConvertFrom-Json
        if ($payload.python -ne '3.14.10' -or -not $payload.isolated -or -not $payload.contained -or
            $payload.digest -ne $reference -or $payload.sqlite -notmatch '^3\.[0-9]+\.[0-9]+$') {
            throw 'Packaged worker isolation or output validation failed.'
        }
        "PASS: Python $($payload.python), SQLite $($payload.sqlite), isolated module paths, and expected fixture digest in $package."
    }
} finally {
    $env:PYTHONHOME = $oldHome
    $env:PYTHONPATH = $oldPath
}
