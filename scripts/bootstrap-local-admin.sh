#!/usr/bin/env bash
# Sent to the Oracle container over stdin by bootstrap-local-admin.ps1.
set -euo pipefail
set +x
export NLS_LANG=AMERICAN_AMERICA.AL32UTF8

if [[ ! "${email:-}" =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]] ||
   [[ ! "${password_hash:-}" =~ ^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$ ]]; then
  echo "Invalid bootstrap input." >&2
  exit 1
fi
if [[ -z "${SMARTDESK_OWNER_PASSWORD:-}" || "$SMARTDESK_OWNER_PASSWORD" == *'"'* ||
      "$SMARTDESK_OWNER_PASSWORD" == *$'\n'* || "$SMARTDESK_OWNER_PASSWORD" == *$'\r'* ]]; then
  echo "Invalid Oracle owner password configuration." >&2
  exit 1
fi

if ! output=$(sqlplus -s /nolog <<SQL
WHENEVER OSERROR EXIT FAILURE ROLLBACK
WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET DEFINE OFF
SET ECHO OFF
SET FEEDBACK OFF
SET VERIFY OFF
SET HEADING OFF
SET SERVEROUTPUT ON
CONNECT SMARTDESK_OWNER/"${SMARTDESK_OWNER_PASSWORD}"@//localhost:1521/XEPDB1
DECLARE
    admin_count PLS_INTEGER;
BEGIN
    LOCK TABLE users IN EXCLUSIVE MODE NOWAIT;
    SELECT COUNT(*) INTO admin_count FROM users WHERE role = 'ADMIN';
    IF admin_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20991, 'ADMIN_ALREADY_EXISTS');
    END IF;
    INSERT INTO users (email, password_hash, role, is_active, must_change_password)
    VALUES (LOWER('${email}'), '${password_hash}', 'ADMIN', 'Y', 'Y');
    COMMIT;
    DBMS_OUTPUT.PUT_LINE('SMARTDESK_BOOTSTRAP_OK');
END;
/
EXIT SUCCESS
SQL
); then
  echo "Bootstrap failed. Oracle codes: $(printf '%s\n' "$output" | grep -oE 'ORA-[0-9]{5}' | sort -u | tr '\n' ' ' || true)" >&2
  exit 1
fi
if ! printf '%s\n' "$output" | grep -q '^SMARTDESK_BOOTSTRAP_OK[[:space:]]*$'; then
  echo "Bootstrap did not complete. Check the Oracle connection." >&2
  exit 1
fi
echo "Administrator created. Password change is required at first login."
