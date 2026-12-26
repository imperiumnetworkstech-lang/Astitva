@echo off
cd /d "%~dp0"
node --env-file=.env dev/tables.mjs
pause
