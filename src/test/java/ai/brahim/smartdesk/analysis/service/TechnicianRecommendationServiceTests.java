package ai.brahim.smartdesk.analysis.service;

import ai.brahim.smartdesk.analysis.domain.AiAnalysisEntity;
import ai.brahim.smartdesk.analysis.repository.AiAnalysisRepository;
import ai.brahim.smartdesk.analysis.repository.JdbcAnalysisRequestRepository;
import ai.brahim.smartdesk.security.domain.SecurityUser;
import ai.brahim.smartdesk.security.domain.UserCredentials;
import ai.brahim.smartdesk.ticket.domain.TicketEntity;
import ai.brahim.smartdesk.ticket.repository.TicketRepository;
import ai.brahim.smartdesk.ticket.service.TicketAccessPolicy;
import ai.brahim.smartdesk.ticket.service.TicketOperationException;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class TechnicianRecommendationServiceTests {
    private final TicketRepository tickets = mock(TicketRepository.class);
    private final AiAnalysisRepository analyses = mock(AiAnalysisRepository.class);
    private final JdbcAnalysisRequestRepository requests = mock(JdbcAnalysisRequestRepository.class);
    private final ObjectMapper mapper = mock(ObjectMapper.class);

    private TechnicianRecommendationService service(boolean enabled) {
        return new TechnicianRecommendationService(tickets, analyses, requests, new TicketAccessPolicy(), mapper, enabled);
    }

    private SecurityUser actor(long id, String role) {
        return new SecurityUser(new UserCredentials(id, "test@example.invalid", "hash", role, true, false));
    }

    private void assignedTo(long id) {
        TicketEntity ticket = TicketEntity.create(1L, "Network", "Unavailable");
        ReflectionTestUtils.setField(ticket, "assignedTechnicianUserId", id);
        when(tickets.findById(42L)).thenReturn(Optional.of(ticket));
    }

    @Test
    void assignedTechnicianCanRequestAndReadStatus() {
        assignedTo(7L);
        AiAnalysisEntity analysis = mock(AiAnalysisEntity.class);
        when(analysis.getStatus()).thenReturn("PENDING");
        when(analyses.findByTicketId(42L)).thenReturn(Optional.of(analysis));
        var result = service(true).request(actor(7L, "TECHNICIAN"), 42L);
        verify(requests).request(42L, 7L);
        assertEquals("PENDING", result.status());
    }

    @Test
    void otherTechniciansAndEmployeesCannotRequest() {
        assignedTo(7L);
        assertThrows(TicketOperationException.class, () -> service(true).request(actor(8L, "TECHNICIAN"), 42L));
        assertThrows(TicketOperationException.class, () -> service(true).request(actor(1L, "EMPLOYEE"), 42L));
        verifyNoInteractions(requests, analyses);
    }

    @Test
    void disabledAiCannotQueueARequest() {
        assignedTo(7L);
        var error = assertThrows(TicketOperationException.class, () -> service(false).request(actor(7L, "TECHNICIAN"), 42L));
        assertEquals("AI_DISABLED", error.getCode());
        verifyNoInteractions(requests, analyses);
    }
}
