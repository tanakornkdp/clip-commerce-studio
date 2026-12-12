$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error 'ไม่พบ Node.js กรุณาติดตั้ง Node.js ก่อนเปิดโปรเจกต์'
    exit 1
}
$url = 'http://127.0.0.1:8767/'
$ready = $false
try { $ready = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch {}
if (-not $ready) {
    Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory $projectRoot -WindowStyle Hidden | Out-Null
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 250
        try {
            $ready = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200
            if ($ready) { break }
        } catch {}
    }
}
if (-not $ready) { Write-Error 'เปิดเซิร์ฟเวอร์ไม่ได้ กรุณารัน node server.js ในโฟลเดอร์โปรเจกต์เพื่อดูข้อผิดพลาด'; exit 1 }
Start-Process $url
