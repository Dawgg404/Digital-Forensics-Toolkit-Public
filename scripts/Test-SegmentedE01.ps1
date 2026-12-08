# SPDX-License-Identifier: Apache-2.0

param(
    [Parameter(Mandatory)] [string]$FixtureDirectory,
    [Parameter(Mandatory)] [string]$ImgCatExecutable
)

$ErrorActionPreference = 'Stop'
$fixture = (Resolve-Path -LiteralPath $FixtureDirectory).ProviderPath
$imgCat = (Resolve-Path -LiteralPath $ImgCatExecutable).ProviderPath
$hashes = @{
    'ext2.raw'       = 'a6c2f0e39afe6c6ab432ca5465349fcefe8dc944398e97b2d957d3f89dbb5d80'
    'ext2.split.E01' = 'd14f130c462b0ab8efb6bb44bbfe5680e00ffaa90538cde84579d1eb0dcac00f'
    'ext2.split.E02' = 'b508375954ec1d1caeed8a6e5fc503f98493816ad6a3af89f5d220244c5f2864'
}
if ((Get-FileHash -LiteralPath $imgCat).Hash -ne '2d11217e876f56f50e8802fd0d8deec5d332fec0d53e12ba09ba8509e470b44a') {
    throw 'img_cat.exe does not match the pinned TSK 4.15.0 fixture-test binary.'
}
function Confirm-SegmentSet([string]$Directory) {
    foreach ($name in 'ext2.split.E01', 'ext2.split.E02') {
        $path = Join-Path $Directory $name
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Required segment is missing: $name." }
        if ((Get-FileHash -LiteralPath $path).Hash -ne $hashes[$name]) {
            throw "Fixture SHA-256 mismatch for $name."
        }
    }
}

function Confirm-FixtureHashes {
    Confirm-SegmentSet $fixture
    if ((Get-FileHash -LiteralPath (Join-Path $fixture 'ext2.raw')).Hash -ne $hashes['ext2.raw']) {
        throw 'RAW reference SHA-256 mismatch.'
    }
}

if (-not ('ToolkitChecks.BoundedWorker' -as [type])) {
    Add-Type -Path (Join-Path $PSScriptRoot 'BoundedWorker.cs')
}
$scratch = (New-Item -ItemType Directory -Force -Path (
    Join-Path $PSScriptRoot ('..\.phase0-cache\segmented-e01-tests\' + [Guid]::NewGuid())
)).FullName
$first = Join-Path $fixture 'ext2.split.E01'
$second = Join-Path $fixture 'ext2.split.E02'
$referenceBytes = 4MB
$digest = [Security.Cryptography.SHA256]::Create()

Confirm-FixtureHashes
try {
    $explicit = [ToolkitChecks.BoundedWorker]::Run($imgCat, @('-i', 'ewf', $first, $second), $scratch, 15000, $referenceBytes, 16KB)
    $auto = [ToolkitChecks.BoundedWorker]::Run($imgCat, @('-i', 'ewf', $first), $scratch, 15000, $referenceBytes, 16KB)
    foreach ($result in @($explicit, $auto)) {
        if ($result.ExitCode -ne 0 -or $result.Stderr.Length -ne 0) {
            throw "E01 reader failed with exit $($result.ExitCode). $([Text.Encoding]::UTF8.GetString($result.Stderr))"
        }
        $hash = [BitConverter]::ToString($digest.ComputeHash($result.Stdout)).Replace('-', '')
        if ($result.Stdout.Length -ne $referenceBytes -or $hash -ne $hashes['ext2.raw']) {
            throw "Decoded E01 bytes differ from the pinned raw reference. Bytes: $($result.Stdout.Length). SHA-256: $hash."
        }
    }
    "PASS: Explicit segments and sibling discovery each matched the 4 MiB raw reference SHA-256 $hash."

    $incomplete = Join-Path $scratch 'ext2.split.E01'
    Copy-Item -LiteralPath $first -Destination $incomplete
    try {
        Confirm-SegmentSet $scratch
        throw 'The fixture harness accepted a missing segment.'
    } catch {
        if ($_.Exception.Message -ne 'Required segment is missing: ext2.split.E02.') { throw }
        'PASS: Segment inventory validation rejected E01 without the required E02 before decoding.'
    }

    # Exercise the external reader separately to measure its behavior without the manifest gate.
    $missing = [ToolkitChecks.BoundedWorker]::Run($imgCat, @('-i', 'ewf', $incomplete), $scratch, 15000, $referenceBytes, 16KB)
    $missingHash = [BitConverter]::ToString($digest.ComputeHash($missing.Stdout)).Replace('-', '')
    $matched = $missing.Stdout.Length -eq $referenceBytes -and $missingHash -eq $hashes['ext2.raw']
    "ENGINE OBSERVATION: With E02 absent, exit $($missing.ExitCode), bytes $($missing.Stdout.Length), matches RAW reference: $matched."
    if ($missing.Stderr.Length) { [Text.Encoding]::UTF8.GetString($missing.Stderr).Trim() }
} finally {
    $digest.Dispose()
    Confirm-FixtureHashes
}
'PASS: The pinned E01, E02 and reference RAW files retained their SHA-256 values.'
