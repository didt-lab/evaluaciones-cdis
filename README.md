# Tablero Evaluaciones CDI — DIDT / IMSS

Aplicación web para visualizar el proceso de evaluación 360° de los Coordinadores de Informática (CDIs) de la Dirección de Informática y Desarrollo Tecnológico (DIDT) del IMSS.

---

## Índice

1. [Cómo funciona el sistema](#1-cómo-funciona-el-sistema)
2. [Requisitos previos](#2-requisitos-previos)
3. [Configuración del entorno local](#3-configuración-del-entorno-local)
4. [Levantar el servidor local](#4-levantar-el-servidor-local)
5. [Flujo de desarrollo (watch + hot-reload)](#5-flujo-de-desarrollo-watch--hot-reload)
6. [Build completo (frontend → backend)](#6-build-completo-frontend--backend)
7. [Despliegue en TFS / Azure DevOps](#7-despliegue-en-tfs--azure-devops)
8. [Despliegue en OpenShift](#8-despliegue-en-openshift)
9. [Referencia de API](#9-referencia-de-api)
10. [Modelo de datos](#10-modelo-de-datos)
11. [Estructura del proyecto](#11-estructura-del-proyecto)

---

## 1. Cómo funciona el sistema

### Arquitectura general

```
Navegador
   │
   │ HTTP (port 4200 en dev / 8082 en prod)
   ▼
Angular 18 (SPA)
   │
   │ REST /api/evaluaciones-cdi/*
   ▼
Spring Boot 3.4  (port 8082)
   │             │
   ▼             ▼
PostgreSQL    PostgreSQL
imss_org.     sgtbdds
(principal)   (fotos)
```

- **Frontend** — Angular 18 con componentes standalone. Un solo componente `DashboardComponent` con cuatro pestañas.
- **Backend** — Spring Boot sirve tanto la API REST como los archivos estáticos del frontend compilado. No hay servidor de frontend separado en producción.
- **Base de datos** — dos datasources PostgreSQL configurados por variables de entorno. El datasource principal contiene los esquemas `evaluaciones_cdi`, `core` y `analytics`. El secundario (`sgtbdds`) se usa para fotos de empleados.

### Pestañas del tablero

| Pestaña | Descripción |
|---------|-------------|
| **Información General** | Tabla con escolaridad, sueldo actual vs propuesto y trayectoria de cada CDI. Exporta a Excel y PDF. |
| **Rankings** | Ranking académico por puntaje (Maestría/Doctorado con cédula suman puntos). |
| **Perfiles** | Carrusel de tarjetas con foto, escolaridad y sueldo propuesto. |
| **Evaluaciones 360** | Ranking dinámico calculado con score ponderado por tipo de evaluador (Jefe / Pares / Subordinados), con desglose por competencia. |

### Fórmula del score 360°

```
score_final = Σ ( AVG(respuestas del tipo) × peso_tipo_evaluador )
```

Ejemplo: Jefe=50%, Pares=30%, Subordinados=20%.

| Rango | Categoría |
|-------|-----------|
| ≥ 90 | Sobresaliente |
| ≥ 80 | Muy Bueno |
| ≥ 70 | Bueno |
| ≥ 60 | Regular |
| < 60 | Área de oportunidad |

---

## 2. Requisitos previos

| Herramienta | Versión mínima | Verificar |
|-------------|---------------|-----------|
| Java JDK | 21 | `java -version` |
| Maven | 3.9+ (o usar el wrapper incluido `mvnw`) | `mvn -version` |
| Node.js | 18 LTS | `node -v` |
| npm | 9+ | `npm -v` |
| Angular CLI | 18 | `ng version` |
| PostgreSQL | 13+ | acceso a los dos schemas |
| Docker | 24+ | solo para build de imagen OpenShift |

Instalar Angular CLI globalmente si no está:

```bash
npm install -g @angular/cli@18
```

---

## 3. Configuración del entorno local

### 3.1 Clonar el repositorio

```bash
git clone https://github.com/didt-lab/evaluaciones-cdis.git
cd evaluaciones-cdis
```

### 3.2 Crear el archivo de propiedades locales

El backend usa perfiles de Spring. Para desarrollo local crea el archivo:

```
backend/src/main/resources/application-local.properties
```

> **Este archivo NO está versionado** (está en `.gitignore`). Nunca lo subas al repositorio — contiene credenciales.

Contenido de ejemplo:

```properties
# Datasource principal: imss_organizacional
spring.datasource.url=jdbc:postgresql://localhost:5432/imss_organizacional
spring.datasource.username=tu_usuario
spring.datasource.password=tu_password

# Datasource secundario: sgtbdds (fotos de empleados)
sgtbdds.datasource.url=jdbc:postgresql://localhost:5432/sgtbdds
sgtbdds.datasource.username=tu_usuario
sgtbdds.datasource.password=tu_password
```

Ajusta host, puerto, base de datos y credenciales según el ambiente al que tengas acceso.

### 3.3 Instalar dependencias del frontend

```bash
cd frontend/gui-evaluacion360
npm install
```

---

## 4. Levantar el servidor local

Se necesitan **dos terminales**: una para el backend y otra para el frontend.

### Terminal 1 — Backend (Spring Boot)

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

En Windows:

```cmd
cd backend
mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=local
```

El backend queda disponible en: `http://localhost:8082`

Puedes verificar que levantó correctamente con:

```bash
curl http://localhost:8082/actuator/health
# { "status": "UP" }
```

### Terminal 2 — Frontend (Angular dev server)

```bash
cd frontend/gui-evaluacion360
npm start
# equivalente a: ng serve --proxy-config proxy.conf.json
```

> El `proxy.conf.json` redirige `/api/*` → `http://localhost:8082`, así el frontend en puerto 4200 habla con el backend en 8082 sin problemas de CORS.

El tablero queda disponible en: **`http://localhost:4200`**

---

## 5. Flujo de desarrollo (watch + hot-reload)

Para iterar rápido sin necesidad de parar el backend:

### Opción A — Frontend solo (recarga automática en el navegador)

Con el backend corriendo, el frontend se actualiza solo al guardar cambios:

```bash
cd frontend/gui-evaluacion360
npm start   # ng serve ya tiene live-reload
```

### Opción B — Compilar frontend y copiar al backend en tiempo real (Windows)

Útil cuando quieres probar cambios con el backend sirviendo los estáticos (sin ng serve):

```bash
cd frontend/gui-evaluacion360
npm run watch:back
# ejecuta watch-and-deploy.ps1
```

El script:
1. Lanza `ng build --watch --configuration development`
2. Detecta cuando el build termina
3. Copia automáticamente `dist/gui-evaluacion360/browser/` → `backend/target/classes/static/`
4. Spring Boot sirve los nuevos estáticos sin reiniciar

Recarga el navegador con `Ctrl + Shift + R` después de cada copia.

### Opción C — Compilar frontend y copiar al source del backend

```bash
cd frontend/gui-evaluacion360
npm run deploy
```

Copia tanto a `target/classes/static/` (runtime) como a `src/main/resources/static/` (fuente). Útil antes de hacer commit de los estáticos.

---

## 6. Build completo (frontend → backend)

Para generar el JAR listo para producción:

```bash
# 1. Compilar Angular en modo producción
cd frontend/gui-evaluacion360
ng build --configuration=production

# 2. Copiar los estáticos al backend (Linux/Mac)
cp -r dist/gui-evaluacion360/browser/. ../../backend/src/main/resources/static/

# En Windows
xcopy /E /Y /I dist\gui-evaluacion360\browser ..\..\backend\src\main\resources\static

# 3. Empaquetar el JAR
cd ../../backend
./mvnw package -DskipTests
```

El JAR generado en `backend/target/ms-evaluacion360-*.jar` contiene el frontend embebido. Se ejecuta con:

```bash
java \
  -DSPRING_DATASOURCE_URL=jdbc:postgresql://host:5432/db \
  -DSPRING_DATASOURCE_USERNAME=user \
  -DSPRING_DATASOURCE_PASSWORD=pass \
  -DSGTBDDS_DATASOURCE_URL=jdbc:postgresql://host:5432/db2 \
  -DSGTBDDS_DATASOURCE_USERNAME=user2 \
  -DSGTBDDS_DATASOURCE_PASSWORD=pass2 \
  -jar target/ms-evaluacion360-*.jar
```

---

## 7. Despliegue en TFS / Azure DevOps

### 7.1 Subir cambios al repositorio TFS

El repositorio original de este proyecto vive en TFS:

```
http://tfs.imss.gob.mx:8080/tfs/IT/SGT/_git/tablero_evaluaciones_CDI
```

Si tienes ambos remotos configurados:

```bash
# Ver remotos actuales
git remote -v

# Agregar TFS si no está
git remote add tfs http://tfs.imss.gob.mx:8080/tfs/IT/SGT/_git/tablero_evaluaciones_CDI

# Push a TFS
git push tfs master

# Push a GitHub
git push github master
```

### 7.2 Pipeline de CI/CD en TFS (azure-pipelines.yml)

Si el proyecto tiene pipeline configurado, un push a `master` dispara el build automáticamente. Los pasos típicos del pipeline son:

1. **Instalar Node 18** y compilar Angular
2. **Copiar estáticos** al directorio `static/` del backend
3. **Compilar Maven** (`mvn package -DskipTests`)
4. **Publicar el artefacto** (JAR)
5. **Desplegar** al servidor o contenedor destino

Si no existe pipeline aún, crear `azure-pipelines.yml` en la raíz del repositorio con los pasos del punto 6 de este manual adaptados para YAML de Azure Pipelines.

---

## 8. Despliegue en OpenShift

El proyecto incluye un `Dockerfile` con build multistage optimizado para imágenes Red Hat UBI (sin dependencia de Docker Hub, no hay rate-limit).

### 8.1 Construir la imagen

```bash
# Desde la raíz del proyecto
docker build -t evaluaciones-cdi:latest .
```

El Dockerfile realiza tres stages:

```
Stage 1 (frontend)  — ubi8/nodejs-18    → ng build --configuration production
Stage 2 (backend)   — ubi8/openjdk-17   → mvn package -DskipTests
Stage 3 (runtime)   — ubi8/openjdk-17-runtime → imagen final mínima
```

La imagen final expone el puerto `8082`.

### 8.2 Variables de entorno requeridas en OpenShift

En la DeploymentConfig o Deployment de OpenShift, configurar las siguientes variables de entorno:

```yaml
env:
  - name: SPRING_DATASOURCE_URL
    value: "jdbc:postgresql://<host>:<port>/<database>"
  - name: SPRING_DATASOURCE_USERNAME
    valueFrom:
      secretKeyRef:
        name: evaluaciones-cdi-secret
        key: db-username
  - name: SPRING_DATASOURCE_PASSWORD
    valueFrom:
      secretKeyRef:
        name: evaluaciones-cdi-secret
        key: db-password
  - name: SGTBDDS_DATASOURCE_URL
    value: "jdbc:postgresql://<host>:<port>/<database>"
  - name: SGTBDDS_DATASOURCE_USERNAME
    valueFrom:
      secretKeyRef:
        name: evaluaciones-cdi-secret
        key: sgtbdds-username
  - name: SGTBDDS_DATASOURCE_PASSWORD
    valueFrom:
      secretKeyRef:
        name: evaluaciones-cdi-secret
        key: sgtbdds-password
```

Crear el Secret en OpenShift:

```bash
oc create secret generic evaluaciones-cdi-secret \
  --from-literal=db-username=<usuario> \
  --from-literal=db-password=<password> \
  --from-literal=sgtbdds-username=<usuario2> \
  --from-literal=sgtbdds-password=<password2>
```

### 8.3 Desplegar desde imagen local

```bash
# Etiquetar para el registry de OpenShift
docker tag evaluaciones-cdi:latest <registry-route>/didt/evaluaciones-cdi:latest

# Login al registry
docker login <registry-route> -u $(oc whoami) -p $(oc whoami -t)

# Push
docker push <registry-route>/didt/evaluaciones-cdi:latest

# Crear/actualizar la aplicación
oc new-app evaluaciones-cdi:latest --name=evaluaciones-cdi
oc expose svc/evaluaciones-cdi --port=8082
```

### 8.4 Desplegar con BuildConfig (build dentro de OpenShift)

```bash
# Crear BuildConfig apuntando al repo GitHub
oc new-build https://github.com/didt-lab/evaluaciones-cdis.git \
  --name=evaluaciones-cdi \
  --strategy=docker

# Lanzar un build
oc start-build evaluaciones-cdi --follow

# Crear la aplicación desde la imagen
oc new-app evaluaciones-cdi:latest
oc expose svc/evaluaciones-cdi --port=8082
```

### 8.5 Verificar el despliegue

```bash
# Estado de los pods
oc get pods -l app=evaluaciones-cdi

# Logs del pod
oc logs -f deployment/evaluaciones-cdi

# Health check
curl http://$(oc get route evaluaciones-cdi -o jsonpath='{.spec.host}')/actuator/health
```

---

## 9. Referencia de API

Base URL: `/api/evaluaciones-cdi`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/escolaridad` | Escolaridad adicional (maestrías, doctorados, cédulas) de cada CDI |
| GET | `/sueldos` | Tabulador con sueldo actual, nuevo sueldo propuesto, diferencia y % incremento |
| GET | `/trayectoria` | Historial de movimientos laborales del CDI |
| GET | `/calificaciones` | Calificaciones finales por rubro |
| GET | `/evaluaciones/resumen` | Ranking 360° calculado con score ponderado |
| GET | `/evaluaciones/por-tipo` | Score desglosado por tipo de evaluador (Jefe / Pares / Subordinados) |
| GET | `/evaluaciones/por-competencia` | Score promedio por competencia evaluada |
| POST | `/fotos/batch` | Fotos base64 de empleados dado un arreglo de matrículas |
| GET | `/actuator/health` | Health check del servidor |

---

## 10. Modelo de datos

### Esquema `evaluaciones_cdi`

```
evaluaciones          → registro maestro de cada evaluación (evaluador → evaluado)
detalle_evaluacion    → respuesta por pregunta (con la valoración seleccionada)
cat_pregunta          → catálogo de preguntas agrupadas por competencia
cat_competencias      → competencias evaluadas (liderazgo, comunicación, etc.)
cat_valoracion        → opciones de respuesta con su peso numérico (0–100)
cat_tipo_evaluador    → tipos de evaluador con su ponderación (Jefe=0.5, Pares=0.3, etc.)
cat_periodo           → períodos de evaluación (activo=true es el período vigente)
cat_evaluados         → catálogo de CDIs que participan como evaluados
cat_tabuladores_sueldo → tabulador de sueldos con propuesta de incremento
```

### Esquemas `core` y `analytics` (datasource principal)

```
core.sgtp_dependientes_empleado   → datos generales del empleado (nombre, matrícula, OOAD)
core.sgtp_escolaridad_adicional   → registros de escolaridad (maestría, doctorado, cédula)
analytics.mv_empleados_dimensional → vista materializada con datos enriquecidos del empleado
core.fotos                        → foto del empleado en base64
```

---

## 11. Estructura del proyecto

```
evaluaciones-cdis/
├── backend/
│   └── src/main/
│       ├── java/mx/gob/imss/evaluacion360/
│       │   ├── Evaluacion360Application.java      ← entry point
│       │   ├── config/
│       │   │   └── DataSourceConfig.java           ← dos datasources con @Qualifier
│       │   ├── controller/
│       │   │   ├── EvaluacionCdiController.java    ← endpoints REST
│       │   │   └── HealthController.java
│       │   └── service/
│       │       └── EvaluacionCdiService.java       ← toda la lógica SQL
│       └── resources/
│           ├── application.properties              ← lee variables de entorno (prod)
│           ├── application-local.properties        ← credenciales locales (NO commit)
│           └── static/                             ← frontend compilado embebido
├── frontend/
│   └── gui-evaluacion360/
│       ├── src/app/
│       │   ├── components/dashboard/
│       │   │   └── dashboard.component.ts          ← componente principal (4 pestañas)
│       │   └── services/
│       │       └── api.service.ts                  ← cliente HTTP hacia /api
│       ├── proxy.conf.json                         ← proxy dev: /api → localhost:8082
│       └── watch-and-deploy.ps1                    ← hot-reload Windows
├── base_de_conocimiento/                           ← reglas de negocio y modelo de datos
├── Dockerfile                                      ← multistage build para OpenShift
└── README.md
```

---

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Angular 18 (standalone components, PrimeNG, ExcelJS) |
| Backend | Spring Boot 3.4 / Java 21 |
| Base de datos | PostgreSQL — dos datasources (imss_organizacional + sgtbdds) |
| Contenedor | Docker multistage con imágenes Red Hat UBI 8 |
| Despliegue | OpenShift / TFS Azure DevOps |
