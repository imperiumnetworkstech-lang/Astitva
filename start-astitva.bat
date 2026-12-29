@echo off
rem Starts the website in the background and opens it. This window closes by itself.
rem Double-click again after changing .env or the server code. stop-astitva.bat stops it.
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist .env copy .env.example .env >nul
rem Closes an older copy of this website that is still running, so the newest code is always the one you see.
powershell -NoProfile -Command "foreach($c in Get-NetTCPConnection -LocalPort 5620 -State Listen -ErrorAction SilentlyContinue){$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$c.OwningProcess); if($p.CommandLine -like '*dev/start.mjs*'){Stop-Process -Id $p.ProcessId -Force; Start-Sleep 1; Write-Host 'Closed the older copy of the website.'}}"
echo Starting ASTITVA...
powershell -NoProfile -Command "$s=Start-Process node -PassThru -ArgumentList '--env-file-if-exists=.env','dev/start.mjs' -WindowStyle Hidden -RedirectStandardOutput astitva.log -RedirectStandardError astitva-errors.log; for($i=0;$i -lt 20;$i++){Start-Sleep 1; if($s.HasExited){exit 1}; try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',5620);$c.Close();Start-Process 'http://localhost:5620';exit 0}catch{}}; exit 1"
if errorlevel 1 (
  echo.
  echo The website could not start. This is why:
  type astitva-errors.log
  pause
)
