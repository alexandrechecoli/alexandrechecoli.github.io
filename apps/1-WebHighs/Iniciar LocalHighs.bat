@echo off
setlocal
set PORT=8935

cd /d "%~dp0"

echo Iniciando servidor local do WebHIGHS (highs.exe nativo) na porta %PORT%...
start "LocalHighs server (feche esta janela para parar)" /min cmd /c "node server\server.js %PORT%"

timeout /t 1 /nobreak >nul

start "" "http://localhost:%PORT%/lp-solver.html"
