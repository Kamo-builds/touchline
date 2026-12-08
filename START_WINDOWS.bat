@echo off
cd /d "%~dp0"
node --version
if errorlevel 1 (
 echo Please install Node.js 24 or later, then reopen this file.
 pause
 exit /b 1
)
echo Open http://localhost:4100 in your browser once the services are listening.
node start.mjs
pause
