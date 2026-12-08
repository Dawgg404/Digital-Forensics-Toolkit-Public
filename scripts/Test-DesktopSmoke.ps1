# SPDX-License-Identifier: Apache-2.0

param(
    [string]$Executable = (Join-Path $PSScriptRoot '..\backend\src-tauri\target\debug\digital-forensics-toolkit.exe'),
    [switch]$KeepOpen
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes

$listeningPorts = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port
if ($listeningPorts -contains 1420) {
    throw 'Stop the development server on port 1420 before testing the embedded frontend.'
}
if ($listeningPorts -contains 9) {
    throw 'The test proxy address must have no listening service.'
}

function Wait-ForCheck($Description, [scriptblock]$Check) {
    $deadline = [DateTime]::UtcNow.AddSeconds(30)
    do {
        $value = & $Check
        if ($value) { return $value }
        Start-Sleep -Milliseconds 250
    } while ([DateTime]::UtcNow -lt $deadline)

    throw "Timed out waiting for $Description."
}

function Find-NamedElement($Window, [string]$Name) {
    $nameCondition = [System.Windows.Automation.PropertyCondition]::new(
        [System.Windows.Automation.AutomationElement]::NameProperty, $Name
    )
    $Window.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $nameCondition)
}

$exePath = (Resolve-Path -LiteralPath $Executable).ProviderPath
$profilePath = Join-Path $PSScriptRoot ('..\.phase0-cache\webview-smoke\' + [Guid]::NewGuid())
$profile = New-Item -ItemType Directory -Path $profilePath -Force
$previousProfile = $env:WEBVIEW2_USER_DATA_FOLDER
$previousBrowserArguments = $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
try {
    $env:WEBVIEW2_USER_DATA_FOLDER = $profile.FullName
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--proxy-server=http://127.0.0.1:9'
    $desktop = Start-Process -FilePath $exePath -WorkingDirectory $profile.FullName -PassThru
} finally {
    $env:WEBVIEW2_USER_DATA_FOLDER = $previousProfile
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = $previousBrowserArguments
}

$passed = $false
try {
    $window = Wait-ForCheck 'the native application window' {
        $desktop.Refresh()
        if ($desktop.HasExited) { throw "The application exited with code $($desktop.ExitCode)." }
        if ($desktop.MainWindowHandle -ne [IntPtr]::Zero) {
            [System.Windows.Automation.AutomationElement]::FromHandle($desktop.MainWindowHandle)
        }
    }
    if ($window.Current.Name -ne 'Digital Forensics Toolkit') {
        throw "Unexpected application window title: $($window.Current.Name)"
    }

    $button = Wait-ForCheck 'the embedded React interface' { Find-NamedElement $window 'Check runtime' }
    $invoke = $button.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
    $invoke.Invoke()

    $null = Wait-ForCheck 'the Rust and SQLite result' {
        Find-NamedElement $window 'Rust backend and SQLite available.'
    }
    if (-not (Find-NamedElement $window 'windows')) {
        throw 'Windows platform was missing from the runtime result.'
    }
    if (-not (Find-NamedElement $window 'x86_64')) {
        throw 'x86_64 architecture was missing from the runtime result.'
    }

    $elements = $window.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )
    $versionText = foreach ($element in $elements) {
        if ($element.Current.Name -match '^3\.\d+\.\d+$') { $element.Current.Name }
    }
    if (-not $versionText) { throw 'SQLite version was missing from the runtime result.' }

    $passed = $true
    Write-Output "PASS: Native window, embedded React UI, Rust IPC, Windows x64, SQLite $($versionText -join ', ')."
} finally {
    if ((-not $KeepOpen -or -not $passed) -and -not $desktop.HasExited) {
        if ($desktop.CloseMainWindow() -and -not $desktop.WaitForExit(5000)) {
            Write-Warning 'The application had not exited five seconds after the close request.'
        }
    }
}
