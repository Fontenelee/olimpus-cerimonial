@echo off
setlocal
cd /d "%~dp0"
set "OLIMPUS_NODE=node"
where node >nul 2>nul
if errorlevel 1 set "OLIMPUS_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
echo Abra http://127.0.0.1:3000 no navegador.
echo Mantenha esta janela aberta. Ctrl+C encerra a previa.
"%OLIMPUS_NODE%" scripts\start.mjs
pause
