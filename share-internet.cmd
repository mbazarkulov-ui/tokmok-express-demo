@echo off
rem TOKMOK EXPRESS DEMO: temporary public link via Cloudflare Quick Tunnel.
rem Keep this file ASCII-only: cmd.exe misreads UTF-8 text.
rem Start the demo first (start-demo.cmd), then run this file.
rem The link changes on every start. Close this window to stop sharing.
title TOKMOK EXPRESS DEMO - public link
cd /d "%~dp0"
set "CF=%~dp0tools\cloudflared.exe"

if not exist "%CF%" (
  echo Downloading cloudflared from github.com/cloudflare/cloudflared ...
  if not exist "%~dp0tools" mkdir "%~dp0tools"
  curl.exe -fL --retry 3 -o "%CF%" https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
  if errorlevel 1 (
    echo Download failed. Check the internet connection and try again.
    pause
    exit /b 1
  )
)

curl.exe -s -o nul http://localhost:4300/api/health
if errorlevel 1 (
  echo The demo server is not running on http://localhost:4300
  echo Start it first with start-demo.cmd, then run this file again.
  pause
  exit /b 1
)

echo.
echo  Public link: look below for a line like  https://xxxx-xxxx.trycloudflare.com
echo  Anyone who has the link can open the demo and log in with the demo accounts.
echo  Close this window to stop sharing.
echo.
"%CF%" tunnel --no-autoupdate --url http://localhost:4300
pause
