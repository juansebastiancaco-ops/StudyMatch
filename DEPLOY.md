# Despliegue de StudyMatch

Arquitectura de despliegue:

- **Frontend** (HTML/JS estatico) → Vercel.
- **Backend** (Java 21 + Quarkus) → Railway usando el `Dockerfile` de la raiz.
- **Base de datos** → MySQL administrado de Railway (compatible con el driver MariaDB).

> Vercel no puede ejecutar Java/Quarkus ni mantener una base de datos MySQL,
> por eso el backend va en un contenedor Docker en Railway.

## 1. Backend + base de datos en Railway

1. Crea un proyecto en <https://railway.app> y elige **Deploy from GitHub repo**
   → `juansebastiancaco-ops/StudyMatch`.
2. En el mismo proyecto agrega el servicio **MySQL** (boton *New → Database → MySQL*).
3. En el servicio del backend (StudyMatch) configura estas variables:

   | Variable      | Valor                                                        |
   |---------------|--------------------------------------------------------------|
   | `DB_URL`      | `jdbc:mariadb://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}` |
   | `DB_HOST`     | `${{MySQL.MYSQLHOST}}`                                       |
   | `DB_PORT`     | `${{MySQL.MYSQLPORT}}`                                       |
   | `DB_NAME`     | `${{MySQL.MYSQLDATABASE}}`                                   |
   | `DB_USER`     | `${{MySQL.MYSQLUSER}}`                                       |
   | `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}`                                   |
   | `DB_INIT`     | `true` (importa `sql/schema.sql` y `sql/seed.sql` al arrancar) |
   | `JWT_SECRET`  | una cadena larga y aleatoria                                 |

   `PORT` lo inyecta Railway automaticamente y el API ya escucha en
   `${PORT:8080}` sobre `0.0.0.0`.
4. En *Settings → Networking* genera un dominio publico
   (por ejemplo `studymatch-api-production.up.railway.app`).
5. Verifica el API: `https://TU-DOMINIO/api/v1/subjects`.

## 2. Frontend en Vercel

1. Edita `frontend/vercel.json` y reemplaza `CAMBIAR-BACKEND` por el dominio
   del backend en Railway:

   ```json
   { "rewrites": [ { "source": "/api/:path*", "destination": "https://TU-BACKEND.up.railway.app/api/:path*" } ] }
   ```

2. Importa el repositorio en <https://vercel.com/new> y configura:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Other
   - **Build Command**: vacio
   - **Output Directory**: vacio (se sirve `frontend/` tal cual)
3. Despliega. La app quedara en `https://<proyecto>.vercel.app`.

## 3. Despliegue por CLI

```bash
# Backend (Railway)
npm i -g @railway/cli
railway login
railway link            # selecciona el proyecto
railway up              # construye el Dockerfile y despliega

# Frontend (Vercel)
npm i -g vercel
vercel login
cd frontend && vercel --prod
```

## Variables de entorno del backend

| Variable        | Descripcion                                  | Defecto |
|-----------------|----------------------------------------------|---------|
| `PORT`          | Puerto HTTP (lo define la plataforma)        | `8080`  |
| `DB_URL`        | JDBC URL de MariaDB/MySQL                    | local   |
| `DB_USER`       | Usuario de la base de datos                  | `studymatch` |
| `DB_PASSWORD`   | Contrasena de la base de datos               | `studymatch` |
| `DB_INIT`       | Importa esquema + seed al arrancar           | `false` |
| `JWT_SECRET`    | Secreto HS256 para los tokens                | dev     |
| `CORS_ORIGINS`  | Origenes permitidos (coma separada)          | `*`     |

## Cuentas de prueba (seed)

- `laura@ufps.edu.co` / `StudyMatch123`
- `carlos@ufps.edu.co` / `StudyMatch123`
