@echo off
setlocal

set "PROJECT_DIR=%~dp0"
set "PHP_EXE="

if exist "C:\xampp\php\php.exe" set "PHP_EXE=C:\xampp\php\php.exe"
if not defined PHP_EXE (
  for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHP_EXE set "PHP_EXE=%%P"
)

if not defined PHP_EXE goto no_php

"%PHP_EXE%" -m | findstr /I /X "pdo_mysql" >nul
if errorlevel 1 goto no_pdo_mysql

"%PHP_EXE%" -m | findstr /I /X "mbstring" >nul
if errorlevel 1 goto no_mbstring

if not exist "%PROJECT_DIR%api\config.php" (
  copy /Y "%PROJECT_DIR%api\config.example.php" "%PROJECT_DIR%api\config.php" >nul
  if errorlevel 1 goto no_config
  echo Criei api\config.php com o exemplo.
  echo Edite esse arquivo e informe os dados do MySQL deste computador.
  echo.
)

powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/index.html' -TimeoutSec 2; if($r.StatusCode -eq 200 -and $r.Content -match '<title>Cashy'){exit 0} else {exit 1} } catch { exit 1 }"
if not errorlevel 1 goto already_running

powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1',8000); exit 0 } catch { exit 1 } finally { $c.Dispose() }"
if not errorlevel 1 goto port_busy

echo Iniciando o Cashy em http://127.0.0.1:8000
echo Antes de usar cadastro e metas, inicie o MySQL e importe database\schema.sql.
echo A janela do servidor PHP ficara aberta enquanto o site estiver em uso.
echo.

start "Cashy - servidor PHP" /D "%PROJECT_DIR%" "%PHP_EXE%" -S 127.0.0.1:8000 -t "%PROJECT_DIR%" "%PROJECT_DIR%router.php"

powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(10); do { try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/index.html' -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0} } catch {}; Start-Sleep -Milliseconds 300 } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 goto server_failed

start "" "http://127.0.0.1:8000/index.html"
echo O Cashy foi aberto no navegador.
echo Para encerrar, feche a janela "Cashy - servidor PHP".
exit /b 0

:already_running
echo O servidor Cashy ja esta ativo na porta 8000. Abrindo no navegador...
start "" "http://127.0.0.1:8000/index.html"
exit /b 0

:port_busy
echo A porta 8000 ja esta sendo usada por outro programa.
echo Feche esse servidor ou programa e execute este arquivo novamente.
echo.
pause
exit /b 1

:server_failed
echo Nao consegui iniciar o servidor PHP na porta 8000.
echo Confira a janela "Cashy - servidor PHP" para ver a mensagem de erro.
echo.
pause
exit /b 1

:no_config
echo Nao consegui criar api\config.php. Confira se a pasta do projeto permite gravacao.
echo.
pause
exit /b 1

:no_pdo_mysql
echo O PHP encontrado nao tem a extensao pdo_mysql habilitada.
echo Ative-a no php.ini do PHP usado ou instale uma versao com suporte ao MySQL.
echo.
pause
exit /b 1

:no_mbstring
echo O PHP encontrado nao tem a extensao mbstring habilitada, necessaria para criar contas.
echo Ative-a no php.ini do PHP usado.
echo.
pause
exit /b 1

:no_php
echo Nao encontrei o PHP.
echo Instale o PHP e adicione php.exe ao PATH, ou use o XAMPP em C:\xampp.
echo.
pause
exit /b 1
