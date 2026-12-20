-- Keep foreign keys and historical activity intact. Deactivation remains reversible.
ALTER TABLE users ADD (
    deleted_at TIMESTAMP(6) WITH TIME ZONE,
    deleted_by_user_id NUMBER(19) REFERENCES users(user_id),
    CONSTRAINT ck_users_deleted CHECK (
        (deleted_at IS NULL AND deleted_by_user_id IS NULL) OR
        (deleted_at IS NOT NULL AND deleted_by_user_id IS NOT NULL AND is_active = 'N')
    )
);

CREATE OR REPLACE TRIGGER trg_retired_account_guard
BEFORE UPDATE ON users
FOR EACH ROW
WHEN (OLD.deleted_at IS NOT NULL)
BEGIN
    RAISE_APPLICATION_ERROR(-20011, 'USER_NOT_FOUND');
END;
/

CREATE OR REPLACE PROCEDURE delete_account(p_actor IN NUMBER, p_target IN NUMBER)
AUTHID DEFINER AS
    v_id users.user_id%TYPE;
    v_count NUMBER;
BEGIN
    -- Same lock order as the assignment and account administration packages.
    FOR r IN (SELECT user_id FROM users WHERE user_id IN (p_actor, p_target) ORDER BY user_id) LOOP
        SELECT user_id INTO v_id FROM users WHERE user_id = r.user_id FOR UPDATE WAIT 5;
    END LOOP;

    SELECT COUNT(*) INTO v_count FROM users
     WHERE user_id = p_actor AND role = 'ADMIN' AND is_active = 'Y';
    IF v_count = 0 OR p_actor = p_target THEN
        RAISE_APPLICATION_ERROR(-20002, 'ACTOR_NOT_AUTHORIZED');
    END IF;

    SELECT user_id INTO v_id FROM users WHERE user_id = p_target AND deleted_at IS NULL;
    SELECT COUNT(*) INTO v_count FROM tickets
     WHERE (owner_user_id = p_target OR assigned_technician_user_id = p_target)
       AND status <> 'CLOSED' AND ROWNUM = 1;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20009, 'ACTIVE_TICKETS_EXIST');
    END IF;

    UPDATE users SET is_active = 'N', deleted_at = SYSTIMESTAMP, deleted_by_user_id = p_actor,
        email = 'deleted-' || LOWER(RAWTOHEX(SYS_GUID())) || '@deleted.invalid',
        password_hash = RPAD('!', 60, '!')
     WHERE user_id = p_target;
EXCEPTION
    WHEN NO_DATA_FOUND THEN RAISE_APPLICATION_ERROR(-20011, 'USER_NOT_FOUND');
    WHEN OTHERS THEN
        IF SQLCODE = -30006 THEN RAISE_APPLICATION_ERROR(-20013, 'RESOURCE_BUSY'); END IF;
        RAISE;
END;
/

-- Direct ticket inserts must serialize with retirement of their owner.
CREATE OR REPLACE TRIGGER trg_ticket_owner_guard
BEFORE INSERT ON tickets
FOR EACH ROW
DECLARE
    v_id users.user_id%TYPE;
BEGIN
    SELECT user_id INTO v_id FROM users WHERE user_id = :NEW.owner_user_id FOR UPDATE WAIT 5;
    SELECT user_id INTO v_id FROM users WHERE user_id = :NEW.owner_user_id AND is_active = 'Y';
EXCEPTION
    WHEN NO_DATA_FOUND THEN RAISE_APPLICATION_ERROR(-20002, 'ACTOR_NOT_AUTHORIZED');
    WHEN OTHERS THEN
        IF SQLCODE = -30006 THEN RAISE_APPLICATION_ERROR(-20013, 'RESOURCE_BUSY'); END IF;
        RAISE;
END;
/

GRANT EXECUTE ON delete_account TO smartdesk_runtime_role;
