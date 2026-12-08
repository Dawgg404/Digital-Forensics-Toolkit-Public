# SPDX-License-Identifier: Apache-2.0

param([Parameter(Mandatory)] [string]$WebViewSdkDirectory)

$ErrorActionPreference = 'Stop'
$sdk = (Resolve-Path -LiteralPath $WebViewSdkDirectory).ProviderPath
$scratch = (New-Item -ItemType Directory -Force -Path (
    Join-Path $PSScriptRoot ('..\.phase0-cache\pdf-tests\' + [Guid]::NewGuid())
)).FullName
$ports = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port
if ($ports -contains 9) { throw 'The WebView2 test proxy port must have no listening service.' }

$sdkFiles = @('Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'WebView2Loader.dll')
foreach ($file in $sdkFiles) {
    $source = Join-Path $sdk $file
    $signature = Get-AuthenticodeSignature -LiteralPath $source
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation') {
        throw "WebView2 publisher verification failed for $file."
    }
    Copy-Item -LiteralPath $source -Destination $scratch
}

$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$probe = Join-Path $scratch 'WebView2PdfProbe.exe'
$core = Join-Path $scratch $sdkFiles[0]
$forms = Join-Path $scratch $sdkFiles[1]
& $compiler /nologo /target:exe /platform:x64 "/out:$probe" /r:System.Windows.Forms.dll /r:System.Drawing.dll "/r:$core" "/r:$forms" (Join-Path $PSScriptRoot 'WebView2PdfProbe.cs')
if ($LASTEXITCODE -ne 0) { throw 'The WebView2 probe build failed.' }
if (-not ('ToolkitChecks.BoundedWorker' -as [type])) {
    Add-Type -Path (Join-Path $PSScriptRoot 'BoundedWorker.cs')
}

$result = [ToolkitChecks.BoundedWorker]::Run($probe, @($scratch), $scratch, 45000, 8KB, 16KB)
$errors = [Text.Encoding]::UTF8.GetString($result.Stderr)
if ($result.ExitCode -ne 0 -or $errors.Trim()) { throw "WebView2 PDF export failed with exit $($result.ExitCode). $errors" }
[Text.Encoding]::UTF8.GetString($result.Stdout).Trim()
$pdf = Join-Path $scratch 'synthetic-report.pdf'
$stream = [IO.File]::OpenRead($pdf)
try {
    $header = [byte[]]::new(5)
    if ($stream.Read($header, 0, $header.Length) -ne 5 -or [Text.Encoding]::ASCII.GetString($header) -ne '%PDF-') {
        throw 'WebView2 output is not a PDF.'
    }
} finally { $stream.Dispose() }
"PDF: $pdf"
Get-FileHash -LiteralPath $pdf | Format-List
