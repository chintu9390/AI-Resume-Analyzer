# ResumeIQ Optional Local Server (Windows PowerShell, Zero Dependencies)
param([int]$Port = 8080)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Url = "http://localhost:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Url)

try {
    $Listener.Start()
    Write-Host "ResumeIQ running at $Url (Press Ctrl+C to stop)" -ForegroundColor Green
    Start-Process $Url

    $MimeTypes = @{
        ".html" = "text/html; charset=utf-8"
        ".css"  = "text/css; charset=utf-8"
        ".js"   = "application/javascript; charset=utf-8"
        ".json" = "application/json; charset=utf-8"
        ".svg"  = "image/svg+xml"
        ".png"  = "image/png"
    }

    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        $RelPath = $Context.Request.Url.AbsolutePath.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }
        $FullPath = Join-Path $Root ($RelPath -replace '/', '\')

        if (Test-Path $FullPath -PathType Leaf) {
            $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
            $Ext = [System.IO.Path]::GetExtension($FullPath).ToLower()
            $Context.Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
            $Context.Response.ContentLength64 = $Bytes.Length
            $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        } else {
            $Context.Response.StatusCode = 404
        }
        $Context.Response.OutputStream.Close()
    }
} finally {
    $Listener.Stop()
    $Listener.Close()
}
