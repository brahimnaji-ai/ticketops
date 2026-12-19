# ADR-008: Oracle 21c XE for local development

- **Status:** Accepted for local configuration, runtime validation pending
- **Date:** 2026-12-17
- **Related decision:** D-031, Oracle AI Database 26ai Free
- **Decision owner:** Project owner approved the local switch to Oracle 21c XE.

## Context

The 26ai Free image and initialized volume consume substantial disk space on the
developer's machine. SmartDesk relies on Oracle PL/SQL, Scheduler, auditing,
privileges and Flyway migrations.

## Decision

Use Oracle Database 21c Express Edition (XE) for the default local Compose
environment. Use `gvenzl/oracle-xe:21.3.0-slim-faststart` and
connect to `XEPDB1`. Use a separate `oracle-xe-data` volume so the existing 26ai
volume cannot be mounted by XE.

The original D-031 specification remains recorded as written. This ADR
documents the local environment deviation. The application retains its Oracle
schema, protected PL/SQL operations, security boundaries and existing migrations.

## Consequences

- Existing `.env` files must use the gvenzl XE image tag. Its initialization
  contract uses `ORACLE_PASSWORD` and `/container-entrypoint-initdb.d`.
- A fresh XE schema is initialized by the setup script. Existing 26ai data is
  preserved in its original volume and requires a separately validated logical
  export/import if it must be transferred.
- The current JDBC driver is retained. Oracle documents 26ai JDBC interoperability
  with 21c.
- XE is an older release. Review patch availability and support requirements
  before any shared deployment. Disk and memory savings depend on the host.
- The frozen 26ai target still requires separate acceptance validation.

## Validation

Run Compose with a fresh XE volume, confirm `XEPDB1` is open, and verify Flyway
V1–V6, Hibernate schema validation, runtime privileges, audit context, Scheduler
jobs and protected ticket workflows. Run the manual Oracle checks in
`src/main/resources/db/manual/` and the API smoke tests. Record image and volume
sizes before claiming storage savings.

Docker access was unavailable during this change. Runtime compatibility and
resource savings remain unverified.

## References

- [Oracle single-instance container instructions](https://github.com/oracle/docker-images/blob/main/OracleDatabase/SingleInstance/README.md)
- [gvenzl Oracle XE image instructions](https://github.com/gvenzl/oci-oracle-xe)
- [Oracle XE downloads](https://www.oracle.com/database/technologies/xe-downloads.html)
- [Oracle JDBC interoperability](https://docs.oracle.com/en/database/oracle/oracle-database/26/jjdbc/JDBC-getting-started.html)
