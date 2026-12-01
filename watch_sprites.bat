@echo off
setlocal
cd /d "%~dp0"
echo Iniciando sincronizador continuo de sprites...
echo Sempre que voce salvar um PNG no Aseprite/Photoshop, ele sincroniza no Roblox Studio em tempo real.
node sync_sprites.cjs --watch
pause
