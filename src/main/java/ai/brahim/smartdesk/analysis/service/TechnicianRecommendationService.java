package ai.brahim.smartdesk.analysis.service;

import ai.brahim.smartdesk.analysis.domain.TicketAnalysisRecommendation;
import ai.brahim.smartdesk.analysis.repository.AiAnalysisRepository;
import ai.brahim.smartdesk.analysis.repository.JdbcAnalysisRequestRepository;
import ai.brahim.smartdesk.security.domain.SecurityUser;
import ai.brahim.smartdesk.ticket.repository.TicketRepository;
import ai.brahim.smartdesk.ticket.service.TicketAccessPolicy;
import ai.brahim.smartdesk.ticket.service.TicketOperationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class TechnicianRecommendationService {
    private final TicketRepository tickets;
    private final AiAnalysisRepository analyses;
    private final JdbcAnalysisRequestRepository requests;
    private final TicketAccessPolicy access;
    private final ObjectMapper mapper;
    private final boolean enabled;

    public TechnicianRecommendationService(TicketRepository tickets, AiAnalysisRepository analyses,
            JdbcAnalysisRequestRepository requests, TicketAccessPolicy access, ObjectMapper mapper,
            @Value("${smartdesk.ai.enabled:false}") boolean enabled) {
        this.tickets = tickets;
        this.analyses = analyses;
        this.requests = requests;
        this.access = access;
        this.mapper = mapper;
        this.enabled = enabled;
    }

    @Transactional(readOnly = true)
    public RecommendationView get(SecurityUser actor, long ticketId) {
        requireAssignment(actor, ticketId);
        var analysis = analyses.findByTicketId(ticketId)
                .orElseThrow(() -> new IllegalStateException("Ticket analysis record is missing"));
        TicketAnalysisRecommendation recommendation = null;
        if ("COMPLETED".equals(analysis.getStatus()) && analysis.getRecommendationsJson() != null) {
            recommendation = mapper.readValue(analysis.getRecommendationsJson(), TicketAnalysisRecommendation.class);
        }
        return new RecommendationView(enabled, analysis.getStatus(), recommendation);
    }

    @Transactional
    public RecommendationView request(SecurityUser actor, long ticketId) {
        requireAssignment(actor, ticketId);
        if (!enabled) {
            throw new TicketOperationException("AI_DISABLED", "AI recommendations are disabled",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
        requests.request(ticketId, actor.userId());
        return get(actor, ticketId);
    }

    private void requireAssignment(SecurityUser actor, long ticketId) {
        access.requireRole(actor, "TECHNICIAN");
        var ticket = tickets.findById(ticketId).orElseThrow(() -> new TicketOperationException(
                "TICKET_NOT_FOUND", "Ticket not found", HttpStatus.NOT_FOUND));
        access.requireVisible(ticket, actor);
    }

    public record RecommendationView(boolean enabled, String status, TicketAnalysisRecommendation recommendation) { }
}
