@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File .\fila.ps1 -Gravar -Enviar -Aprovar
pause
