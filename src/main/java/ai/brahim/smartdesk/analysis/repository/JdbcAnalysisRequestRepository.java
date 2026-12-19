package ai.brahim.smartdesk.analysis.repository;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcAnalysisRequestRepository {
    private final JdbcTemplate jdbc;

    public JdbcAnalysisRequestRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void request(long ticketId, long actorId) {
        jdbc.execute((ConnectionCallback<Void>) connection -> {
            try (var statement = connection.prepareCall(
                    "{call SMARTDESK_OWNER.PKG_TICKET_ANALYSIS_REQUEST.REQUEST_ANALYSIS(?, ?)}")) {
                statement.setLong(1, ticketId);
                statement.setLong(2, actorId);
                statement.execute();
                return null;
            }
        });
    }
}
