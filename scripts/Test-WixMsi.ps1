# SPDX-License-Identifier: Apache-2.0

param(
    [Parameter(Mandatory)] [string]$Installer,
    [Parameter(Mandatory)] [string]$WebViewInstaller,
    [Parameter(Mandatory)] [string]$Application
)

$ErrorActionPreference = 'Stop'
$msi = (Resolve-Path -LiteralPath $Installer).ProviderPath
$runtime = (Resolve-Path -LiteralPath $WebViewInstaller).ProviderPath
$app = Get-Item -LiteralPath $Application
$signature = Get-AuthenticodeSignature -LiteralPath $runtime
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation') {
    throw 'The local WebView2 standalone installer did not pass publisher verification.'
}

# Open the database read-only. No installer actions are invoked.
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Security.Cryptography;

public static class MsiContentCheck
{
    public static string RuntimeHash(string package, int applicationBytes)
    {
        uint database;
        Check(MsiOpenDatabase(package, IntPtr.Zero, out database), "open package");
        try
        {
            RequireX64(database);
            RequireString(database, "SELECT `Value` FROM `Property` WHERE `Property` = 'ALLUSERS'", "1");
            RequireString(database, "SELECT `Target` FROM `CustomAction` WHERE `Action` = 'InvokeStandalone'", "/silent /install");
            RequireString(database, "SELECT `Source` FROM `CustomAction` WHERE `Action` = 'InvokeStandalone'", "MicrosoftEdgeWebView2RuntimeInstaller.exe");
            Query(database, "SELECT `FileSize` FROM `File` WHERE `File` = 'Path'", record => {
                if (MsiRecordGetInteger(record, 1) != applicationBytes)
                    throw new InvalidOperationException("The MSI application size does not match the built executable.");
                return null;
            });
            return Query(database, "SELECT `Data` FROM `Binary` WHERE `Name` = 'MicrosoftEdgeWebView2RuntimeInstaller.exe'", HashStream);
        }
        finally { MsiCloseHandle(database); }
    }

    private static void RequireX64(uint database)
    {
        uint summary;
        Check(MsiGetSummaryInformation(database, null, 0, out summary), "open summary");
        try
        {
            uint kind;
            int integer;
            var text = new System.Text.StringBuilder(64);
            uint length = (uint)text.Capacity;
            Check(MsiSummaryInfoGetProperty(summary, 7, out kind, out integer, IntPtr.Zero, text, ref length), "read template");
            if (!text.ToString().StartsWith("x64;", StringComparison.Ordinal))
                throw new InvalidOperationException("Unexpected MSI platform template: " + text);
        }
        finally { MsiCloseHandle(summary); }
    }

    private static void RequireString(uint database, string query, string expected)
    {
        Query(database, query, record => {
            var text = new System.Text.StringBuilder(512);
            uint length = (uint)text.Capacity;
            Check(MsiRecordGetString(record, 1, text, ref length), query);
            if (text.ToString() != expected) throw new InvalidOperationException("Unexpected MSI value for " + query);
            return null;
        });
    }

    private static string Query(uint database, string query, Func<uint, string> read)
    {
        uint view;
        Check(MsiDatabaseOpenView(database, query, out view), "prepare " + query);
        try
        {
            Check(MsiViewExecute(view, 0), "execute " + query);
            uint record;
            Check(MsiViewFetch(view, out record), "fetch " + query);
            try { return read(record); }
            finally { MsiCloseHandle(record); }
        }
        finally { MsiCloseHandle(view); }
    }

    private static string HashStream(uint record)
    {
        using (var hash = SHA256.Create())
        {
            var buffer = new byte[1024 * 1024];
            while (true)
            {
                uint count = (uint)buffer.Length;
                Check(MsiRecordReadStream(record, 1, buffer, ref count), "read WebView2 stream");
                if (count == 0) break;
                hash.TransformBlock(buffer, 0, (int)count, buffer, 0);
            }
            hash.TransformFinalBlock(new byte[0], 0, 0);
            return BitConverter.ToString(hash.Hash).Replace("-", "");
        }
    }

    private static void Check(uint error, string operation)
    {
        if (error != 0) throw new Win32Exception((int)error, "Read-only MSI query failed (" + error + "): " + operation);
    }

    [DllImport("msi.dll", CharSet = CharSet.Unicode)] private static extern uint MsiOpenDatabase(string path, IntPtr mode, out uint database);
    [DllImport("msi.dll", CharSet = CharSet.Unicode)] private static extern uint MsiDatabaseOpenView(uint database, string query, out uint view);
    [DllImport("msi.dll")] private static extern uint MsiViewExecute(uint view, uint record);
    [DllImport("msi.dll")] private static extern uint MsiViewFetch(uint view, out uint record);
    [DllImport("msi.dll", CharSet = CharSet.Unicode)] private static extern uint MsiRecordGetString(uint record, uint field, System.Text.StringBuilder text, ref uint length);
    [DllImport("msi.dll", CharSet = CharSet.Unicode)] private static extern uint MsiGetSummaryInformation(uint database, string path, uint updateCount, out uint summary);
    [DllImport("msi.dll", CharSet = CharSet.Unicode)] private static extern uint MsiSummaryInfoGetProperty(uint summary, uint property, out uint kind, out int value, IntPtr fileTime, System.Text.StringBuilder text, ref uint length);
    [DllImport("msi.dll")] private static extern int MsiRecordGetInteger(uint record, uint field);
    [DllImport("msi.dll")] private static extern uint MsiRecordReadStream(uint record, uint field, [Out] byte[] bytes, ref uint length);
    [DllImport("msi.dll")] private static extern uint MsiCloseHandle(uint handle);
}
'@

$embeddedHash = [MsiContentCheck]::RuntimeHash($msi, [int]$app.Length)
if ($embeddedHash -ne (Get-FileHash -LiteralPath $runtime).Hash) { throw 'The embedded runtime differs from the Microsoft-signed file.' }
"PASS: x64 per-machine MSI, expected application size, offline install action, and embedded Microsoft-signed WebView2 payload SHA-256 $embeddedHash."
Get-FileHash -LiteralPath $msi,$app.FullName,$runtime | Format-List
