@echo off
setlocal
cd /d "%~dp0"

where docker >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker no esta instalado o no esta en el PATH.
    echo Instala Docker Desktop y vuelve a ejecutar este script.
    pause
    exit /b 1
)

if not exist ".env" (
    copy /y ".env.example" ".env" >nul
    echo Se creo el archivo .env a partir de .env.example.
    echo Edita las claves (DB_ROOT_PASSWORD, DB_PASSWORD, JWT_SECRET) y guarda.
    notepad ".env"
    pause
    exit /b 0
)

set "APP_PORT=3000"
for /f "usebackq tokens=1,2 delims==" %%a in (".env") do (
    if /i "%%a"=="APP_PORT" set "APP_PORT=%%b"
)

echo Levantando contenedores (app + MariaDB)...
docker compose up -d --build
if errorlevel 1 (
    echo [ERROR] No se pudo iniciar. Revisa con: docker compose logs
    pause
    exit /b 1
)

echo Esperando a que la base de datos y la aplicacion esten listas...
set "STATUS=starting"
set /a TRIES=0

:waitloop
if /i "%STATUS%"=="healthy" goto ready
set /a TRIES+=1
if %TRIES% gtr 60 goto notready
timeout /t 2 /nobreak >nul
for /f "delims=" %%s in ('docker inspect --format "{{.State.Health.Status}}" chc-app 2>nul') do set "STATUS=%%s"
goto waitloop

:notready
echo.
echo La aplicacion aun se esta inicializando. Espera un momento y refresca el navegador.
echo Si el problema persiste revisa: docker compose logs -f app
docker compose ps
start "" "http://localhost:%APP_PORT%/login"
endlocal
exit /b 0

:ready
echo.
echo Aplicacion lista en http://localhost:%APP_PORT%
docker compose ps
start "" "http://localhost:%APP_PORT%/login"
endlocal
exit /b 0