@echo off
setlocal
cd /d "%~dp0"
title Sincronizador Nuvem Roblox (Open Cloud)
echo ======================================================
echo    SINCRONIZADOR NUVEM ROBLOX OPEN CLOUD
echo ======================================================
echo Monitorando seus PNGs do Aseprite / Photoshop...
echo Ao salvar, o arquivo sobe DIRETO para os servidores da Roblox.
echo.
node watch_sprites_cloud.cjs
pause
