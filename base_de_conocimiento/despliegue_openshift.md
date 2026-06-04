# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Gestión de Talento Institucional (GTI)** — IMSS DIDT. A talent management system serving IMSS employees. Angular 18 SPA consuming a Java Spring Boot backend. Data flows from Oracle SIAP (institutional, read-only) via ETL into PostgreSQL (analytics + complementary data).

## Commands

### Frontend (`frontend/gui-talentos/`)
```bash
cd frontend/gui-talentos
npm start          # ng serve — dev server on :4200
npm run build      # Production build
npm run watch      # Watch mode for development
```

### Backend ETL / Scheduler (`backend/`)
```bash
cd backend
npm start          # Inicia el servidor Node.js (:3001) + scheduler automático
npm run dev        # Igual pero con nodemon (auto-restart)
```

El servidor Node.js debe estar corriendo en paralelo con el backend Java porque es quien ejecuta el scheduler:
- **Cada hora**: refresca todas las vistas materializadas del schema `analytics`
- **Diariamente a las 6 AM**: sync completo Oracle → PostgreSQL (empleados, capacitación, trayectoria, fotos, competencias, metas, calificaciones)

Para correr sincronizaciones manualmente:
```bash
cd backend
npm run etl:sync                              # Sync datos base (empleados, capacitación, trayectoria)
node scripts/etl-fotos-metas-competencias.js  # Sync evaluaciones y fotos
node scripts/etl-ausentismo-no-rog.js         # Sync ausentismo
```

### Java Backend (separate repo)
```powershell
cd c:\Users\ivan.mejia\Proyectos\ms-talentos-java
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.10.7-hotspot"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
# http://localhost:8080
```

### TFS Sync (deployment)
```powershell
.\sync-to-tfs.ps1 -Target frontend -m "feat: descripcion"   # Angular → guisgt-portal
.\sync-to-tfs.ps1 -Target backend -m "feat: descripcion"    # Java → ms-talentos-java
.\sync-to-tfs.ps1 -Target all -m "feat: descripcion"        # Ambos
```
After push: OpenShift → Compilaciones → Iniciar compilación del microservicio correspondiente.

### Utility Scripts
```bash
cd backend
node scripts/exportar-cumpleanos-csv.js --no-ooad 09         # Exportar cumpleaños por OOAD a CSV
node scripts/import-capacitacion-csv.js                       # Importar capacitación desde CSV
```

## Architecture

```
Angular 18 (:4200)  +  PrimeNG 17
      │
      └─→ Java Spring Boot 3.4 (:8080)  — Java 21, repo: ms-talentos-java
              │                   │
         Oracle SIAP         PostgreSQL (:5432)
         (read-only)         (analytics + complementary)
              │
     Node.js (:3001) ETL scheduler — this repo's backend/
```

The Java Spring Boot backend lives in a separate TFS repository (`ms-talentos-java`). The `backend/` Node.js server must run alongside Java — su rol es ejecutar el scheduler que sincroniza Oracle → PostgreSQL y refresca las vistas materializadas. No sirve peticiones al frontend.

Frontend `apiUrl` is configured in `frontend/gui-talentos/src/environments/environment.ts` (defaults to `http://localhost:8080/api`).

### TFS Repositories

| Repo | Descripción |
|------|-------------|
| `ms-talentos-java` | Backend Java (Principal) |
| `guisgt-portal` | Frontend Angular |
| `ms-talentos-core` | Backend Node.js (Legacy) |
| `bd-sgt` | Scripts de BD |

### Data Architecture

**Oracle SIAP** — institutional read-only views (`ERHCUB0.*`):
- `INN_GENERALES`, `INN_CAPACITACION`, `INN_TRAYECTORIA`, `INN_COMPETENCIAS`, `INN_METAS`, `INN_CALIFICACIONES`, `INN_ESTRUCTURA`, `INN_FOTOS`, `INN_AUSENTISMO`, `INN_AUSENTISMO_NO_ROG`, `INN_DESCENDENCIA`, `INN_SERVICIOS`

**Oracle `INN_GENERALES` columns** (para queries directos en DBeaver):
`OOAD`, `MATRICULA`, `NOMBRE`, `RFC`, `CURP`, `NSS`, `CIUDAD`, `MUNICIPIO`, `CODIGO_POSTAL`, `FECHA_INGRESO`, `NACIONALIDAD`, `TIP_CON`, `CLAVE_PUESTO`, `DESCRIPCION_PUESTO`, `CLAVE_DEPARTAMENTO`, `DESCRIPCION_DEPARTAMENTO`, `CVE_DEPENDENCIA`, `DEPENDENCIA`, `CVE_IP`, `ESCOLARIDAD_CLAVE`, `ESCOLARIDAD_DESCRIPCION`, `CEDULA_PROFESIONAL`, `CORREO_PERSONAL`, `CORREO_INSTITUCIONAL`, `SEXO_DESCRIPCION`, `CLAVE_BAJA`, `DESCRIPCION_BAJA`, `FECHA_BAJA`, `ESTATUS`, `FECHA_JUBILACION`, `SITUACION_PARENTAL`, `NO_OOAD`

**Oracle `INN_METAS` columns** (evaluador = jefe del evaluado):
`FILA`, `PERIODO`, `MAT_EVALUADOR`, `NOM_EVALUADOR`, `CVE_DEPTO_EVALUADOR`, `NOM_DEPTO_EVALUADOR`, `MAT_EVALUADO`, `NOM_EVALUADO`, `CVE_DEPTO_EVALUADO`, `NOM_DEPTO_EVALUADO`, `NUMERO_META`, `META`, `PONDERACION_META`, `MET_ALIMET`, `MET_TIPIND`, `PAM_NOMPAR`, `CUMPLIMIENTO_ESPERADO`, `PROYECTO`, `PORCENTAJE_CUMPLIDO`, `CALIFICACION`

> **Nota Oracle vs PostgreSQL**: Oracle usa `SUBSTR()`, `TO_NUMBER()`, `ROWNUM`, `||` para concat. PostgreSQL usa `SUBSTRING(... FROM ... FOR ...)`, `CAST(... AS INTEGER)`, `LIMIT`, `CONCAT()`. Filtrar por OOAD: Oracle `NO_OOAD = '22'`, PostgreSQL `d.no_ooad = '22'` (join con `mv_empleados_dimensional`).

**PostgreSQL schemas**:
- `raw` — ETL replica of Oracle tables
- `staging` — normalized views (`v_empleados`, `v_capacitacion`, `v_trayectoria`)
- `analytics` — materialized views for dashboards (`mv_dashboard_kpis`, `mv_empleados_dimensional`, `mv_organigrama`, `mv_distribucion_escolaridad`, `mv_ausentismo_no_rog`, etc.)
- `public` — catalogs + complementary data (`escolaridad_adicional`, `idiomas`, `capacitacion_adicional`, `usuarios`, `cat_niveles_puesto`, `cat_orden_adscripciones`)

ETL scheduler (configured in `backend/config/scheduler.js`): hourly materialized view refresh, daily 6 AM full Oracle sync.

**Extraer cumpleaños del CURP**: posiciones 5-6 = año, 7-8 = mes, 9-10 = día. Año > 30 → prefijo '19', else '20'.

### Frontend Structure

All Angular components are **standalone** (no NgModules). Routes protected by `authGuard`/`loginGuard` from `src/app/guards/auth.guard.ts`. API calls centralized in `src/app/services/api.service.ts`, which reads `environment.apiUrl`.

Key modules:
- `expediente/` — main employee digital file (loads data in two phases: basic immediately, evaluations lazy on tab focus)
- `explorador-colaboradores/` — employee search filtered by OOAD context
- `organigrama/` + `organigrama-operativo/` — org hierarchy visualization
- `analitica-reportes/` — analytics with sub-routes for rotation/absenteeism detail
- `dashboard/` — KPI cards + charts backed by PostgreSQL materialized views

OOAD multi-tenant context managed by `src/app/services/ooad-context.service.ts`. Interceptors in `src/app/interceptors/` handle JWT token injection.

### API Endpoints (Java Spring Boot)

The Java backend exposes the same endpoint contract originally prototyped in `backend/routes/`. Key endpoints:
- `GET /api/employees/dashboard/stats` — KPIs from PostgreSQL `mv_dashboard_kpis`
- `GET /api/employees/dashboard/explorador` — filterable employee list from `mv_empleados_dimensional`
- `GET /api/employees/:matricula/basic` — immediate render (Oracle)
- `GET /api/employees/:matricula/profile` — full profile Phase 1 (Oracle)
- `GET /api/employees/:matricula/evaluaciones` — Phase 2 lazy load (Oracle)
- `GET /api/complemento/:matricula/escolaridad` — additional education (PostgreSQL)
- `GET /api/organigrama-operativo/...` — operational org structure (PostgreSQL)
- `GET /api/health` — health check
- `GET /api/cache/stats`, `POST /api/cache/flush` — cache management

## Environment Variables

ETL scripts (`backend/.env`):
```
PG_HOST, PG_PORT, PG_DATABASE, PG_USER, PG_PASSWORD   # PostgreSQL
DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_SERVICE     # Oracle SIAP
```

PostgreSQL defaults to `localhost:5432/talentos` with user `postgres` if env vars not set.

## Code Conventions

- Angular components use `inject()` function-style DI, not constructor injection
- The `backend/` directory in this repo is ETL-only; do not add API logic there
- All Spanish variable/comment names throughout (domain language is Spanish)
- Materialized views must be refreshed after structural data changes; use `REFRESH MATERIALIZED VIEW CONCURRENTLY` where possible
- The `backend/scripts/` directory contains SQL migration scripts (`.sql`) and ETL scripts (`.js`) — run manually or via npm scripts
- When generating Oracle queries (DBeaver): use `SUBSTR()`, `||`, `ROWNUM`, `TO_NUMBER()` — not PostgreSQL syntax
- OOAD 39 includes multiple direcciones; filter DIDT with `DEPENDENCIA = 'DIRECCION INNOVACION Y DES TECNOLOGICO'`

<!-- code-review-graph MCP tools -->
## MCP Tools: code-review-graph

**IMPORTANT: This project has a knowledge graph. ALWAYS use the
code-review-graph MCP tools BEFORE using Grep/Glob/Read to explore
the codebase.** The graph is faster, cheaper (fewer tokens), and gives
you structural context (callers, dependents, test coverage) that file
scanning cannot.

### When to use graph tools FIRST

- **Exploring code**: `semantic_search_nodes` or `query_graph` instead of Grep
- **Understanding impact**: `get_impact_radius` instead of manually tracing imports
- **Code review**: `detect_changes` + `get_review_context` instead of reading entire files
- **Finding relationships**: `query_graph` with callers_of/callees_of/imports_of/tests_for
- **Architecture questions**: `get_architecture_overview` + `list_communities`

Fall back to Grep/Glob/Read **only** when the graph doesn't cover what you need.

### Key Tools

| Tool | Use when |
|------|----------|
| `detect_changes` | Reviewing code changes — gives risk-scored analysis |
| `get_review_context` | Need source snippets for review — token-efficient |
| `get_impact_radius` | Understanding blast radius of a change |
| `get_affected_flows` | Finding which execution paths are impacted |
| `query_graph` | Tracing callers, callees, imports, tests, dependencies |
| `semantic_search_nodes` | Finding functions/classes by name or keyword |
| `get_architecture_overview` | Understanding high-level codebase structure |
| `refactor_tool` | Planning renames, finding dead code |

### Workflow

1. The graph auto-updates on file changes (via hooks).
2. Use `detect_changes` for code review.
3. Use `get_affected_flows` to understand impact.
4. Use `query_graph` pattern="tests_for" to check coverage.
