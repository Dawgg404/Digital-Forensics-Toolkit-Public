// SPDX-License-Identifier: Apache-2.0

using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class WebView2PdfProbe
{
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 1) return 2;
        string directory = Path.GetFullPath(args[0]);
        string destination = Path.Combine(directory, "synthetic-report.pdf");
        if (!Directory.Exists(directory) || File.Exists(destination)) return 2;

        int result = 1;
        using (var window = new Form { ShowInTaskbar = false, Opacity = 0 })
        using (var view = new WebView2 { Dock = DockStyle.Fill })
        {
            window.Controls.Add(view);
            window.Shown += async (sender, e) =>
            {
                try
                {
                    await Export(view, directory, destination);
                    Console.WriteLine("WebView2 " + view.CoreWebView2.Environment.BrowserVersionString +
                                      " exported the synthetic page with page networking disabled.");
                    result = 0;
                }
                catch (Exception error) { Console.Error.WriteLine(error); }
                finally { window.Close(); }
            };
            Application.Run(window);
        }
        return result;
    }

    private static async Task Export(WebView2 view, string directory, string destination)
    {
        var options = new CoreWebView2EnvironmentOptions("--proxy-server=http://127.0.0.1:9");
        var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(directory, "profile"), options);
        await view.EnsureCoreWebView2Async(environment);
        var core = view.CoreWebView2;
        await core.CallDevToolsProtocolMethodAsync("Network.enable", "{}");
        await core.CallDevToolsProtocolMethodAsync("Network.emulateNetworkConditions",
            "{\"offline\":true,\"latency\":0,\"downloadThroughput\":0,\"uploadThroughput\":0}");

        var loaded = new TaskCompletionSource<bool>();
        EventHandler<CoreWebView2NavigationCompletedEventArgs> onLoaded = (sender, e) => loaded.TrySetResult(e.IsSuccess);
        core.NavigationCompleted += onLoaded;
        try
        {
            core.NavigateToString(ReportHtml);
            if (!await loaded.Task) throw new InvalidOperationException("The synthetic report failed to load.");
        }
        finally { core.NavigationCompleted -= onLoaded; }

        var settings = environment.CreatePrintSettings();
        settings.PageWidth = 8.27;
        settings.PageHeight = 11.69;
        settings.MarginTop = 0.65;
        settings.MarginBottom = 0.65;
        settings.MarginLeft = 0.75;
        settings.MarginRight = 0.75;
        settings.ShouldPrintHeaderAndFooter = false;
        settings.ShouldPrintBackgrounds = true;
        if (!await core.PrintToPdfAsync(destination, settings))
            throw new InvalidOperationException("WebView2 did not complete PDF export.");
    }

    private const string ReportHtml = @"<!doctype html>
<html lang='en'><head><meta charset='utf-8'>
<meta http-equiv='Content-Security-Policy' content=""default-src 'none'; style-src 'unsafe-inline'"">
<title>Synthetic disk finding</title>
<style>
body { color: #181c20; font: 11pt Segoe UI, sans-serif; line-height: 1.5; margin: 0; }
h1 { font-size: 23pt; margin: 0 0 4pt; }
h2 { font-size: 14pt; margin-top: 24pt; }
p { margin: 8pt 0; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 6pt 8pt; border-bottom: 1px solid #ccd4da; }
th { width: 22%; background: #eef1f3; }
code { font-size: 8.5pt; overflow-wrap: anywhere; }
</style></head><body>
<h1>Synthetic disk finding</h1>
<p>Case DFT-SYN-001</p>
<h2>Source and method</h2>
<table><tbody>
<tr><th scope='row'>Evidence</th><td>SYN-MBR-001</td></tr>
<tr><th scope='row'>SHA-256</th><td><code>01a855a9f28f8531b73dddd9baac2b6bebfed515117fcf735f7779d19f28cf92</code></td></tr>
<tr><th scope='row'>Worker</th><td>The Sleuth Kit 4.15.0 mmls</td></tr>
</tbody></table>
<h2>Finding</h2>
<p>One type-07 partition starts at LBA 2048 and ends at LBA 4095. Sector size is 512 bytes.</p>
<p>Source locator: SYN-MBR-001, partition table entry at byte 446.</p>
<p>Scope: synthetic Phase 0 export fixture.</p>
</body></html>";
}
