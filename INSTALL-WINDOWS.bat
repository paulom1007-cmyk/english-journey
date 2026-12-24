@echo off
cd /d "%~dp0"
echo ==========================================
echo    English Journey - Windows Launcher
echo ==========================================
where node >nul 2>nul
if %errorlevel%==0 (
  if not exist "node_modules" (
    echo Installing dependencies ^(first time only^)...
    call npm install
  )
  echo Starting English Journey...
  call npm start
) else (
  echo Node.js is not installed. Opening the official Windows installer ^(.exe^) download page...
  start "" "https://github.com/paulom1007-cmyk/english-journey/releases/latest"
)
pause
