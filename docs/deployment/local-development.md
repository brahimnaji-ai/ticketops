# Local development infrastructure

## Prerequisites

- Docker Desktop using Linux containers and Docker Compose v2.
- Node.js 24 and npm for frontend development and builds.
- Access to Docker Hub for the gvenzl Oracle XE image.
- A local copy of `.env.example` named `.env` with three distinct development passwords.

Local Compose uses `gvenzl/oracle-xe:21.3.0-slim-faststart` and PDB `XEPDB1` under [ADR-008](../architecture/adr-008-oracle-local-development.md). The existing `ojdbc17:23.26.4.0.0` driver is retained. Oracle documents 26ai JDBC interoperability with 21c. Runtime validation remains pending.

- [gvenzl Oracle XE container documentation](https://github.com/gvenzl/oci-oracle-xe)
- [Oracle JDBC driver downloads and JDK certification](https://www.oracle.com/database/technologies/appdev/jdbc-downloads.html)
- [Spring Boot 4.2 system requirements](https://docs.spring.io/spring-boot/system-requirements.html)
- [Spring Boot 4.2 managed dependency versions](https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html)
- [Flyway Oracle database support](https://documentation.red-gate.com/fd/oracle-database-277579323.html)
- [Official Maven image tags](https://hub.docker.com/_/maven)

The API container runs the packaged application as UID 10001. Compose starts only the API and Oracle. The D-035 frontend is packaged in the same JAR. See [frontend build and validation](../frontend/validation.md). The API image defaults to smartdesk-api:local and can be selected with SMARTDESK_API_IMAGE.

## Start

In PowerShell, from the repository root:

```powershell
Copy-Item .env.example .env
# Edit .env and set three distinct local passwords without double quotes.
npm ci --prefix frontend
npm --prefix frontend run build
./mvnw.cmd --batch-mode clean verify
docker compose up --build --wait
```

The first Oracle startup initializes the database and may take several minutes. The checked-in Oracle setup script creates the `SMARTDESK_DATA` tablespace, the Flyway owner `SMARTDESK_OWNER`, and the restricted runtime account `SMARTDESK_APP`. The script runs only when Oracle initializes a new data volume. Password values come from `.env`; the checked-in example contains placeholders only. V3 needs `CREATE ANY CONTEXT` for Flyway to create the trusted audit namespace. Fresh-volume bootstrap grants it temporarily; for an existing volume, run `docker/oracle/admin/01-configure-smartdesk-privileges.sql` before starting the API. After V3 succeeds, run `docker/oracle/admin/02-revoke-owner-context-bootstrap-privilege.sql` as SYSDBA to remove the bootstrap privilege.

The UI and API are available at http://localhost:8080/. Oracle is published on 127.0.0.1:1521 for local administration, and the API connects over the private Compose network at oracle-db:1521/XEPDB1. The oracle-xe-data volume retains database files when containers are recreated.

## Create the first administrator

Flyway seeds categories only. Once Oracle is healthy and the application JAR
has been built, run the following from the repository root in PowerShell.

```powershell
.\scripts\bootstrap-local-admin.ps1
```

Enter the administrator email and a temporary password when prompted. Use at
least 12 characters and at most 72 UTF-8 bytes. The tool hashes the password
locally using the application's BCrypt library. It connects as the Oracle
schema owner and creates the account only if no administrator exists.
The first login requires a password change. Subsequent accounts should be
created through the administrator UI. The tool leaves the database volume
and Flyway migrations unchanged.

If the JAR is missing, run `.\mvnw.cmd package -DskipTests` first. If the
owner password in `.env` was changed after volume initialization, restore
the value used to initialize the database before running the bootstrap.

## Readiness and checks

```powershell
docker compose ps
docker compose logs --tail 100 oracle-db
docker compose exec smartdesk-api wget -q -O - http://localhost:8080/actuator/health/readiness
docker compose exec oracle-db sqlplus -s / as sysdba
```

The Oracle health check runs SQL*Plus as a local administrative probe and verifies it can switch to `XEPDB1`. The API readiness check uses Actuator and includes the datasource health indicator. In the SQL*Plus session, verify the PDB and configured tablespace:

```sql
ALTER SESSION SET CONTAINER = XEPDB1;
SELECT name, open_mode FROM v$pdbs WHERE name = 'XEPDB1';
SELECT tablespace_name FROM dba_tablespaces WHERE tablespace_name = 'SMARTDESK_DATA';
EXIT;
```

Run Java validation from the host with `./mvnw.cmd clean verify`. Do not use `docker compose down -v` unless you intentionally want to delete the persistent database volume.

## Build and run the API image

Build the frontend and verify the application before building the production image.

```powershell
npm ci --prefix frontend
npm --prefix frontend run build
./mvnw.cmd --batch-mode clean verify
docker compose up --build --wait
```

The image contains the packaged application and Java 25 runtime. Compose supplies database and optional Gemini values at runtime. The container runs as the unprivileged smartdesk user. Oracle remains a separate service.

To run an image published by a successful push to `main`, authenticate to GHCR with a token that can read packages, set the SHA tag reported by the workflow, and start Compose without rebuilding:

```powershell
$env:SMARTDESK_API_IMAGE = "ghcr.io/brahimnaji-ai/smartdesk-backend:<commit-sha>"
docker login ghcr.io
docker compose pull smartdesk-api
docker compose up -d --no-build --wait
```

The GitHub Actions workflow validates pull requests and pushes to `main`. Only the successful `main` push publishes `ghcr.io/brahimnaji-ai/smartdesk-backend:<full-commit-sha>`, using the job-scoped `GITHUB_TOKEN` with `packages: write`. Deployment remains a manual Compose operation.

## Credential handling

`.env` is ignored by Git. `ORACLE_SYS_PASSWORD` is used only to initialize local database administrator credentials; Spring connects as `SMARTDESK_APP`, and Flyway connects as `SMARTDESK_OWNER`. Do not reuse development values in production. Production secrets must come from the deployment secret manager, outside Compose and Git.

## Manual checks not covered by unit tests

- Start Compose and verify both containers become healthy.
- Recreate the Oracle container and confirm `oracle-xe-data` preserves the database.
- Connect with a SQL client to `XEPDB1` and confirm `SMARTDESK_DATA` and both accounts exist.
- Confirm the application connects as `SMARTDESK_APP` and Flyway uses `SMARTDESK_OWNER` once migrations are added.


## Switching from 26ai

Set ORACLE_IMAGE=gvenzl/oracle-xe:21.3.0-slim-faststart in your existing .env. Compose uses a new oracle-xe-data volume. The old 26ai volume remains separate. Export and import data through a validated logical migration if needed. Do not attach the old volume to XE.
