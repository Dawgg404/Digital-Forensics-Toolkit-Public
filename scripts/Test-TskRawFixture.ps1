# SPDX-License-Identifier: Apache-2.0

param(
    [Parameter(Mandatory)] [string]$MmlsExecutable
)

$ErrorActionPreference = 'Stop'
$mmls = (Resolve-Path -LiteralPath $MmlsExecutable).ProviderPath
$expectedBinaryHash = 'a5cd58e6f70b5b413a2730812d5f3582ab93fce8864e2c1981bd1431784cb69e'
if ((Get-FileHash -LiteralPath $mmls -Algorithm SHA256).Hash -ne $expectedBinaryHash) {
    throw 'mmls.exe does not match the pinned Windows binary in DEPENDENCIES.md.'
}
$fixtureDirectory = New-Item -ItemType Directory -Force -Path (
    Join-Path $PSScriptRoot ('..\.phase0-cache\synthetic-mbr\' + [Guid]::NewGuid())
)
$image = Join-Path $fixtureDirectory.FullName 'synthetic-mbr.raw'

$mbr = [byte[]]::new(512)
# One type-07 primary partition at LBA 2048, length 2048 sectors, and an MBR signature.
$mbr[450] = 0x07
[BitConverter]::GetBytes([uint32]2048).CopyTo($mbr, 454)
[BitConverter]::GetBytes([uint32]2048).CopyTo($mbr, 458)
$mbr[510] = 0x55
$mbr[511] = 0xaa

$stream = [IO.File]::Open($image, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
try {
    $stream.SetLength(4MB)
    $stream.Write($mbr, 0, $mbr.Length)
} finally {
    $stream.Dispose()
}

if (-not ('ToolkitChecks.BoundedWorker' -as [type])) {
    Add-Type -Path (Join-Path $PSScriptRoot 'BoundedWorker.cs')
}
$before = (Get-FileHash -LiteralPath $image -Algorithm SHA256).Hash
try {
    $result = [ToolkitChecks.BoundedWorker]::Run($mmls, @('-i', 'raw', $image), $fixtureDirectory.FullName, 15000, 64KB, 16KB)
} finally {
    $after = (Get-FileHash -LiteralPath $image -Algorithm SHA256).Hash
    if ($before -ne $after) { throw 'The fixture changed during the TSK smoke test.' }
}
$output = [Text.Encoding]::UTF8.GetString($result.Stdout)
$errors = [Text.Encoding]::UTF8.GetString($result.Stderr)
$output | Write-Output
if ($result.ExitCode -ne 0) { throw "mmls exited with code $($result.ExitCode). $errors" }
if ($errors.Trim()) { throw "mmls reported unexpected diagnostics. $errors" }
if ($output -notmatch '(?m)^\s*\d+:\s+\S+\s+0*2048\s+0*4095\s+0*2048\s+.*0x07') {
    throw 'mmls did not report the expected synthetic partition.'
}

Write-Output "PASS: Primary partition bounds and unchanged fixture SHA-256 $after."
