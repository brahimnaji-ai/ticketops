package ai.brahim.smartdesk;

import ai.brahim.smartdesk.category.repository.JdbcCategoryManagementRepository;
import ai.brahim.smartdesk.ticket.repository.JdbcTicketManagementRepository;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementCreator;
import org.springframework.jdbc.support.KeyHolder;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RestrictedInsertTests {
    @Test
    void insertsOnlyColumnsGrantedToTheRuntimeRole() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        Connection connection = mock(Connection.class);
        when(connection.prepareStatement(any(String.class), any(String[].class)))
                .thenReturn(mock(PreparedStatement.class));
        when(jdbc.update(any(PreparedStatementCreator.class), any(KeyHolder.class))).thenAnswer(call -> {
            call.getArgument(0, PreparedStatementCreator.class).createPreparedStatement(connection);
            call.getArgument(1, KeyHolder.class).getKeyList().add(Map.of("ID", 42L));
            return 1;
        });

        assertEquals(42L, new JdbcTicketManagementRepository(jdbc).create(7L, "Network", "Unavailable"));
        assertEquals(42L, new JdbcCategoryManagementRepository(jdbc).createCategory("NETWORK", "Network"));
        verify(connection).prepareStatement(
                org.mockito.ArgumentMatchers.argThat(sql -> sql.contains(
                        "TICKETS (OWNER_USER_ID, TITLE, DESCRIPTION)")), org.mockito.ArgumentMatchers.eq(new String[]{"TICKET_ID"}));
        verify(connection).prepareStatement(
                org.mockito.ArgumentMatchers.argThat(sql -> sql.contains(
                        "CATEGORIES (CODE, NAME)")), org.mockito.ArgumentMatchers.eq(new String[]{"CATEGORY_ID"}));
    }
}
