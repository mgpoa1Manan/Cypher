@echo off
REM Builds Cypher-portable.exe. Needs Node.js ONCE on the machine that builds (https://nodejs.org, LTS).
REM The finished .exe needs nothing installed to run.
where node >nul 2>nul || (echo Node.js not found. Install the LTS from https://nodejs.org then run this again. & pause & exit /b 1)
call npm install --no-audit --no-fund || (echo npm install failed & pause & exit /b 1)
call npm run dist:win || (echo build failed & pause & exit /b 1)
echo.
echo Done. Your app is in the "release" folder: Cypher-portable.exe
start "" release
pause
