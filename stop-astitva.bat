@echo off
rem Stops the website that start-astitva.bat started.
powershell -NoProfile -Command "foreach($c in Get-NetTCPConnection -LocalPort 5620 -State Listen -ErrorAction SilentlyContinue){$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$c.OwningProcess); if($p.CommandLine -like '*dev/start.mjs*'){Stop-Process -Id $p.ProcessId -Force; Start-Sleep 1; Write-Host 'Closed the website.'}}"
