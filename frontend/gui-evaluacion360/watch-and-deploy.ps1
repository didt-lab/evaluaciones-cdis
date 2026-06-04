# watch-and-deploy.ps1
# Ejecutar en PowerShell desde la carpeta frontend/gui-evaluacion360:
#   .\watch-and-deploy.ps1

$src  = Join-Path $PSScriptRoot "dist\gui-evaluacion360\browser"
$dest = Join-Path $PSScriptRoot "..\..\backend\target\classes\static"

Write-Host "[watch] Iniciando ng build --watch..." -ForegroundColor Cyan

# Lanza ng build --watch y redirige stdout a un pipe
$proc = Start-Process -FilePath "cmd.exe" `
  -ArgumentList "/c npx ng build --watch --configuration development 2>&1" `
  -WorkingDirectory $PSScriptRoot `
  -PassThru -NoNewWindow -RedirectStandardOutput "$PSScriptRoot\.watch-output.txt"

# Monitorea el archivo de salida en tiempo real
$lastCopy = [datetime]::MinValue
$reader   = [System.IO.StreamReader]::new("$PSScriptRoot\.watch-output.txt")

while (-not $proc.HasExited) {
    $line = $reader.ReadLine()
    if ($line -ne $null) {
        Write-Host $line
        # Detecta "Build at" o "complete" que indica build listo
        if ($line -match "complete|Build at") {
            $now = [datetime]::Now
            if (($now - $lastCopy).TotalSeconds -gt 2) {
                $lastCopy = $now
                Start-Sleep -Milliseconds 500
                if (Test-Path $src) {
                    Write-Host "[deploy] Copiando a $dest ..." -ForegroundColor Yellow
                    robocopy $src $dest /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
                    Write-Host "[deploy] Listo. Recarga el navegador (Ctrl+Shift+R)" -ForegroundColor Green
                }
            }
        }
    } else {
        Start-Sleep -Milliseconds 200
    }
}

$reader.Close()
Remove-Item "$PSScriptRoot\.watch-output.txt" -ErrorAction SilentlyContinue
