# SmartDesk

SmartDesk is an internal IT incident management application with a React web interface, a Spring Boot API and an Oracle database. Employees report incidents, administrators assign them, and technicians resolve them.

## Features

| Role | Workflows |
| --- | --- |
| Employee | Create and track tickets, comment, and accept or reject resolutions |
| Technician | Work on assigned tickets, comment, submit resolutions, and request AI recommendations |
| Administrator | Classify and assign tickets, manage accounts and categories, and logically delete eligible accounts |
| All roles | Sign in, change temporary passwords, and view in-app notifications |

AI recommendations are optional and advisory. Only the assigned technician can request one. Official ticket decisions remain subject to the normal workflow.

## Architecture

The React application is packaged with the Spring Boot API and served from the same origin. The backend is a feature-based modular monolith. Oracle enforces protected transactional operations through PL/SQL, and Flyway manages schema migrations.

| Component | Technology |
| --- | --- |
| Web | React, TypeScript, Vite |
| Backend | Java 25, Spring Boot, Spring Security, Spring Data JPA, JDBC |
| Local database | Oracle 21c XE, PL/SQL, Flyway |
| AI | Spring AI, Gemini |
| Delivery | Maven Wrapper, Docker Compose, GitHub Actions, GHCR |

The local Oracle version is documented in [ADR-008](docs/architecture/adr-008-oracle-local-development.md). The original specification retains its 26ai target.

## Quick start on Windows

Install Git, Java 25, Node.js 24 with npm, and Docker Desktop with Linux containers. Start Docker Desktop before launching the application.

### 1. Clone

```powershell
git clone https://github.com/brahimnaji-ai/ticketops.git
cd ticketops
```

If you already have a local checkout, update its remote URL instead of cloning again.

```powershell
git remote set-url origin https://github.com/brahimnaji-ai/ticketops.git
```

### 2. Configure

```powershell
Copy-Item .env.example .env
notepad .env
```

Replace the three placeholder passwords with distinct local values. Keep an existing configured `.env` if you already have one. Database passwords are set during initial volume creation, so changing the file alone does not change accounts in an existing database.

### 3. Start

```powershell
.\Start-SmartDesk.bat
```

The launcher installs frontend dependencies, builds the UI, packages the application and starts the API and Oracle containers. Initial Oracle startup may take several minutes. The browser opens when the services are ready.

The default URL is [http://localhost:8080](http://localhost:8080). Set `SMARTDESK_API_PORT` in `.env` to change the host port.

### 4. Create the first administrator

After startup, run

```powershell
.\scripts\bootstrap-local-admin.ps1
```

Enter an email and a temporary password of at least 12 characters and at most 72 UTF-8 bytes. The first login requires a password change. Create subsequent accounts through the administrator interface.

## Optional Gemini recommendations

AI is disabled by default. To enable it, set `SMARTDESK_AI_ENABLED=true`, `SMARTDESK_GEMINI_API_KEY` and optionally `SMARTDESK_GEMINI_MODEL` in your private `.env`, then restart the API with `docker compose up -d --build smartdesk-api`.

An assigned technician opens a ticket and selects **Generate recommendation**. The worker processes the request and the UI displays the result. Ticket title, description and active category codes are sent to Gemini. Review the [AI workflow](docs/ai/analysis-worker.md) and [ADR-009](docs/architecture/adr-009-technician-requested-ai.md) before enabling external processing.

## Build and verify manually

From the repository root in PowerShell, with `.env` configured

```powershell
npm ci --prefix frontend
npm --prefix frontend test
npm --prefix frontend run build
.\mvnw.cmd clean verify
docker compose up --build --wait
```

On Linux or macOS use `./mvnw clean verify` for Maven. For frontend development, run `npm --prefix frontend run dev` with the API available on port 8080.

```powershell
docker compose ps
docker compose logs --tail 100 smartdesk-api
docker compose down
```

`docker compose down` retains the database volume. Adding `-v` deletes it and its data. For existing databases, Oracle privilege updates and migrations, see the [local development guide](docs/deployment/local-development.md).

## Security

- Server-side sessions, BCrypt, role and resource authorization, and CSRF protection.
- Separate Oracle schema owner and restricted runtime accounts.
- Keep `.env`, passwords, session cookies and API keys out of Git. Use deployment-managed secrets for shared environments.

## Repository guide

| Path | Purpose |
| --- | --- |
| `src/main/java` | Backend features and security |
| `src/main/resources` | Configuration and Flyway migrations |
| `frontend` | React application and client tests |
| `docker/oracle` | Oracle setup and administration scripts |
| `scripts` | Local administrator bootstrap tools |
| `docs` | Architecture, API contracts and operations |

## Documentation

- [Local development and deployment](docs/deployment/local-development.md)
- [Frontend validation](docs/frontend/validation.md)
- [Architecture](docs/architecture/overview.md) and [package structure](docs/architecture/package-structure.md)
- [Ticket API](docs/api/ticket-management.md) and [administration API](docs/api/admin-management.md)
- [Database schema](docs/database/schema.md) and [administration exercises](docs/database/administration-exercises.md)
- [Authentication checks](docs/security/manual-authentication-checklist.md)
- [UML diagrams](docs/uml/v2/README.md), [traceability](docs/traceability/decision-acceptance-matrix.md) and [release readiness](docs/release/1.0.0-readiness.md)
