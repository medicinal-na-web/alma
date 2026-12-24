@echo off
cd /d "%~dp0"
powershell -NoProfile -File robo.ps1 ensaio
pause
