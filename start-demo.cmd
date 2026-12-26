@echo off
rem TOKMOK EXPRESS DEMO launcher. Keep this file ASCII-only: cmd.exe misreads UTF-8 text.
title TOKMOK EXPRESS DEMO - http://localhost:4300
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Install Node.js 22.13 or newer: https://nodejs.org
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 goto :fail
)

if not exist dist\index.html (
  echo Building the interface...
  call npm run build
  if errorlevel 1 goto :fail
)

rem Open the browser a few seconds after the server starts.
start "" cmd /c "timeout /t 4 >nul & start http://localhost:4300"
call npm start
goto :eof

:fail
echo.
echo Something went wrong. See the messages above.
pause
exit /b 1
