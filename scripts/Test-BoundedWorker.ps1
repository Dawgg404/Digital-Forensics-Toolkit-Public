# SPDX-License-Identifier: Apache-2.0

$ErrorActionPreference = 'Stop'
if (-not ('ToolkitChecks.BoundedWorker' -as [type])) {
    Add-Type -Path (Join-Path $PSScriptRoot 'BoundedWorker.cs')
}

$node = (Get-Command node.exe -CommandType Application).Source
$scratch = (New-Item -ItemType Directory -Force -Path (
    Join-Path $PSScriptRoot ('..\.phase0-cache\worker-tests\' + [Guid]::NewGuid())
)).FullName
$fixture = Join-Path $scratch 'controlled worker.cjs'
$pidFile = Join-Path $scratch 'child.pid'
[IO.File]::WriteAllText($fixture, @'
const { spawn } = require('node:child_process');
const { writeFileSync } = require('node:fs');
switch (process.argv[2]) {
  case 'normal':
    process.stdout.write(JSON.stringify(process.argv.slice(3)));
    process.stderr.write('e'.repeat(8192));
    break;
  case 'stdout':
    process.stdout.write('o'.repeat(40000));
    break;
  case 'stderr':
    process.stderr.write('e'.repeat(40000));
    break;
  case 'exit-with-child':
  case 'descendant-timeout': {
    const stdio = process.argv[2] === 'exit-with-child' ? 'ignore' : ['ignore', 'inherit', 'inherit'];
    const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio });
    writeFileSync(process.argv[3], String(child.pid));
    if (process.argv[2] === 'exit-with-child') process.exit(0);
    setInterval(() => {}, 1000);
    break;
  }
  case 'running-timeout':
    setInterval(() => {}, 1000);
    break;
  case 'nonzero':
    process.stderr.write('controlled failure');
    process.exitCode = 7;
    break;
}
'@)

function Assert-WorkerFailure([string]$Mode, [string]$Expected, [int]$TimeoutMs = 5000) {
    try {
        $null = [ToolkitChecks.BoundedWorker]::Run($node, @($fixture, $Mode, $pidFile), $scratch, $TimeoutMs, 8KB, 8KB)
    } catch {
        if ($_.Exception.GetBaseException().Message -notmatch $Expected) { throw }
        "PASS: $Mode. $($_.Exception.GetBaseException().Message)"
        return
    }
    throw "Expected worker failure in $Mode."
}

$arguments = @('two words', '', 'quote"inside', 'trailing\', 'slash\"quote')
$normal = [ToolkitChecks.BoundedWorker]::Run($node, (@($fixture, 'normal') + $arguments), $scratch, 5000, 8KB, 8KB)
$returned = [Text.Encoding]::UTF8.GetString($normal.Stdout) | ConvertFrom-Json
if ($normal.ExitCode -ne 0 -or $normal.Stderr.Length -ne 8192 -or $returned.Count -ne $arguments.Count) {
    throw 'Normal worker returned the wrong exit code, output length or argument count.'
}
for ($index = 0; $index -lt $arguments.Count; $index++) {
    if ($arguments[$index] -cne $returned[$index]) { throw "Argument $index did not round-trip." }
}
'PASS: Structured arguments and concurrent stdout and stderr, with stderr exactly at its limit.'

Assert-WorkerFailure 'stdout' 'stdout limit'
Assert-WorkerFailure 'stderr' 'stderr limit'
Assert-WorkerFailure 'running-timeout' 'deadline' 600

function Assert-OwnedDescendantExited([string]$Mode) {
    $ownedChildId = [int](Get-Content -Raw -LiteralPath $pidFile)
    $deadline = [DateTime]::UtcNow.AddSeconds(3)
    do {
        $ownedChild = Get-Process -Id $ownedChildId -ErrorAction SilentlyContinue
        if (-not $ownedChild -or $ownedChild.HasExited) { break }
        Start-Sleep -Milliseconds 100
    } while ([DateTime]::UtcNow -lt $deadline)
    if ($ownedChild -and -not $ownedChild.HasExited) { throw "An owned descendant survived cleanup in $Mode." }
    "PASS: The owned descendant exited in $Mode."
}

# The job owns descendants even if the direct parent has already exited.
$finished = [ToolkitChecks.BoundedWorker]::Run($node, @($fixture, 'exit-with-child', $pidFile), $scratch, 5000, 8KB, 8KB)
if ($finished.ExitCode -ne 0) { throw 'The parent-exit fixture failed.' }
Assert-OwnedDescendantExited 'exit-with-child'
Assert-WorkerFailure 'descendant-timeout' 'deadline' 1500
Assert-OwnedDescendantExited 'descendant-timeout'

$nonzero = [ToolkitChecks.BoundedWorker]::Run($node, @($fixture, 'nonzero'), $scratch, 5000, 8KB, 8KB)
if ($nonzero.ExitCode -ne 7 -or [Text.Encoding]::UTF8.GetString($nonzero.Stderr) -cne 'controlled failure') {
    throw 'Worker exit code or failure diagnostics were lost.'
}
'PASS: Nonzero process exit and bounded stderr remained available to the caller.'
