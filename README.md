# Sistema de Inventario y Ventas - CHC (Refactor)

Aplicación de inventario, ventas, despachos y nómina. El despliegue de producción usa **Docker Compose** con una base de datos **MariaDB** y el dump consolidado del proyecto.

## Estructura

- `frontend/`: React 19 + Vite 7 + Tailwind CSS 4 (se compila dentro de la imagen Docker).
- `backend/`: API REST Node.js + Express sobre MySQL/MariaDB (mysql2), autenticación JWT.
- `db nuevas/mi_app_astro_db.sql`: **base de datos de producción** (cuadre de la app + tablas `payroll_*` + vista `v_payroll_resumen`).
- `db nuevas/nomina_db (1).sql`: dump legado de nómina. **No se usa**.
- `Dockerfile`: build multi-etapa (compila el frontend y lo sirve desde Express).
- `docker-compose.yml`: app + MariaDB con importación automática del dump.

## Producción con Docker

### Requisitos

- Docker Desktop (incluye Docker Compose).
- Node.js **no** es necesario en la máquina de producción.

### Primera puesta en marcha

1. Copia `.env.example` a `.env` y cambia los valores:
   - `DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (usa claves alfanuméricas).
   - `APP_PORT` (puerto publicado en el host, por defecto `3000`).
2. Ejecuta `start-app.bat` (crea `.env` si falta y abre el navegador), o manualmente:

   ```bat
   docker compose up -d --build
   ```

3. Abre `http://localhost:3000/login`.

La base de datos se importa automáticamente **solo la primera vez** que se crea el volumen `db_data`. El dump ya incluye los usuarios existentes (p. ej. `admin`) tal como estaban en la base original.

### Operación

```bat
docker compose ps                 :: estado de los servicios
docker compose logs -f app        :: logs del backend
docker compose logs -f db         :: logs de MariaDB
docker compose down               :: detener (conserva los datos)
docker compose down -v            :: DETENER Y BORRAR LA BASE DE DATOS
```

Para aplicar cambios al dump en una instalación existente hay que recrear el volumen (`docker compose down -v` + `up`), lo que **borra las ventas capturadas**. En ese caso genera primero un respaldo desde Configuración o con `mysqldump`.

### Verificación

- Salud del backend (incluye ping a la BD): `GET /api/health` → `{"ok":true,"status":"up"}`.
- El contenedor `app` tiene `HEALTHCHECK` y Compose espera a que MariaDB esté sana antes de iniciar.

## Seguridad incluida

- Todas las rutas de datos y nómina requieren JWT; los GET de documentos, productos, clientes, BCV y despachos también.
- `JWT_SECRET` es obligatorio en producción (el servidor no arranca sin él en `NODE_ENV=production`).
- CORS solo se abre a los orígenes definidos en `CORS_ORIGIN` (vacío = mismo origen).
- Eliminar un documento también elimina su orden/ítems de despacho en una sola transacción.

## Desarrollo local

1. Copia `backend/.env.example` a `backend/.env` y configura la BD local:
   ```ini
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=tu_clave
   DB_NAME=mi_app_astro_db
   JWT_SECRET=una_cadena_larga
   CORS_ORIGIN=http://localhost:5173
   ```

2. Backend:
   ```bat
   cd backend
   npm install
   npm run dev
   ```

3. Frontend (el proxy de Vite envía `/api` al backend):
   ```bat
   cd frontend
   npm install
   npm run dev
   ```

   Abre `http://localhost:5173/login`.

## Notas técnicas

- La vista de resumen de nómina es `v_payroll_resumen` (no `v_nomina_resumen`).
- Categorías de productos de nómina admiten `ESMECHE`; los movimientos de nómina admiten `AHORRO`.
- IVA del 16% solo aplica a documentos en VES (frontend y backend usan la misma regla).
- El desglose por tallas de los despachos se conserva y se devuelve al reabrir una orden; no se puede editar una orden que ya tiene entregas registradas.

## Despliegue en VPS (Portainer)

- Repositorio: `https://github.com/Doudoer/appointment` (rama `main`).
- Stack `chc-app` en Portainer creado desde el repositorio Git, usando `docker-compose.prod.yml`; Portainer consulta el repo cada 5 minutos y, al detectar un commit nuevo, reconstruye la imagen en el VPS y redespliega.
- Flujo de trabajo: cambios locales → `git add` / `git commit` / `git push` → despliegue automático en el VPS (intervalo de 5 min).
- URL pública: **https://adminchc.site** (y `https://www.adminchc.site`). DNS en Spaceship: `A @` y `A www` → `166.0.112.122`.
- TLS: Caddy (`chc-caddy`, con la configuracion embebida en el compose) emite y renueva certificados Let's Encrypt automáticamente; HTTP redirige a HTTPS; HSTS y cabeceras de seguridad activas. Certificados persistidos en el volumen `caddy_data`.
- El puerto 3000 no se publica al exterior; la app solo es accesible a través de Caddy en 80/443.
- Variables sensibles (`DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `JWT_SECRET`) viven en el entorno del stack en Portainer, no en el repositorio.
- La base de datos no está en el repositorio (contiene datos personales). En volúmenes nuevos, importar el dump una sola vez:
  ```bash
  docker cp mi_app_astro_db.sql chc-db:/tmp/
  docker exec chc-db sh -c 'mysql -uroot -p"$MARIADB_ROOT_PASSWORD" mi_app_astro_db < /tmp/mi_app_astro_db.sql'
  ```
- Los volúmenes `chc-app_db_data`, `chc-app_caddy_data` y `chc-app_caddy_config` se conservan entre despliegues.
Cada push a `main` reconstruye y redespliega el stack automaticamente; el sondeo de Portainer (`/api/gitops/sources/1`, intervalo `5m`) revisa el repositorio cada 5 minutos.
