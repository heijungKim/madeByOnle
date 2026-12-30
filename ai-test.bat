@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js LTS is required. Install it from https://nodejs.org and run this file again.
  start "" https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules\@openai\codex" call npm install --no-audit --no-fund
node tools\ai-test.js
pause
