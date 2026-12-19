-- AI processing requires an explicit request from the assigned technician.
ALTER TABLE ai_analyses DROP CONSTRAINT ck_analyses_status;
ALTER TABLE ai_analyses ADD CONSTRAINT ck_analyses_status
    CHECK (status IN ('WAITING', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'));

-- Cancel unrequested work queued by the previous automatic workflow.
UPDATE ai_analyses
   SET status = 'WAITING', attempt_count = 0, processing_started_at = NULL,
       lease_expires_at = NULL, processing_token = NULL, completed_at = NULL,
       recommendations_json = NULL, error_detail = NULL
 WHERE status IN ('PENDING', 'PROCESSING');

CREATE OR REPLACE PACKAGE pkg_ticket_analysis_request AUTHID DEFINER AS
    PROCEDURE request_analysis(p_ticket_id IN NUMBER, p_actor_id IN NUMBER);
END pkg_ticket_analysis_request;
/

CREATE OR REPLACE PACKAGE BODY pkg_ticket_analysis_request AS
    PROCEDURE request_analysis(p_ticket_id IN NUMBER, p_actor_id IN NUMBER) IS
        v_role users.role%TYPE;
        v_active users.is_active%TYPE;
        v_technician tickets.assigned_technician_user_id%TYPE;
        v_ticket_id tickets.ticket_id%TYPE;
    BEGIN
        SELECT role, is_active INTO v_role, v_active FROM users
         WHERE user_id = p_actor_id FOR UPDATE WAIT 5;
        IF v_role <> 'TECHNICIAN' OR v_active <> 'Y' THEN
            RAISE_APPLICATION_ERROR(-20002, 'ACTOR_NOT_AUTHORIZED');
        END IF;
        SELECT assigned_technician_user_id INTO v_technician FROM tickets
         WHERE ticket_id = p_ticket_id FOR UPDATE WAIT 5;
        IF v_technician IS NULL OR v_technician <> p_actor_id THEN
            RAISE_APPLICATION_ERROR(-20002, 'ACTOR_NOT_AUTHORIZED');
        END IF;
        -- Concurrent requests for the same ticket share the active analysis.
        UPDATE ai_analyses
           SET status = 'PENDING', attempt_count = 0, processing_started_at = NULL,
               lease_expires_at = NULL, processing_token = NULL, completed_at = NULL,
               recommendations_json = NULL, error_detail = NULL
         WHERE ticket_id = p_ticket_id AND status IN ('WAITING', 'FAILED', 'COMPLETED');
    EXCEPTION
        WHEN NO_DATA_FOUND THEN RAISE_APPLICATION_ERROR(-20010, 'TICKET_OR_ACTOR_NOT_FOUND');
        WHEN OTHERS THEN
            IF SQLCODE = -30006 THEN RAISE_APPLICATION_ERROR(-20013, 'RESOURCE_BUSY'); END IF;
            RAISE;
    END request_analysis;
END pkg_ticket_analysis_request;
/

GRANT EXECUTE ON pkg_ticket_analysis_request TO smartdesk_runtime_role;
