@echo off
rem Inicia o servidor local do WebPython e abre o navegador.
setlocal
set PORTA=8765
cd /d "%~dp0"

set PY=python
where python >nul 2>nul || set PY=py
where %PY% >nul 2>nul || (
  echo Python nao encontrado. Instale em https://www.python.org/downloads/
  pause
  exit /b 1
)

rem Abre o navegador depois de 2 segundos, tempo para o servidor subir.
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:%PORTA%/"

echo WebPython em http://127.0.0.1:%PORTA%/
echo Feche esta janela ou pressione Ctrl+C para encerrar.
echo.
%PY% -m http.server %PORTA% --bind 127.0.0.1

rem So chega aqui se o servidor parar ou nao conseguir iniciar.
echo.
echo O servidor foi encerrado. Se nao chegou a abrir, a porta %PORTA% pode estar em uso.
pause
