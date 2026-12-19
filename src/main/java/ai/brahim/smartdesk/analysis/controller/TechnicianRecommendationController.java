package ai.brahim.smartdesk.analysis.controller;

import ai.brahim.smartdesk.analysis.service.TechnicianRecommendationService;
import ai.brahim.smartdesk.security.domain.SecurityUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets/{ticketId}/recommendation")
@PreAuthorize("hasRole('TECHNICIAN')")
public class TechnicianRecommendationController {
    private final TechnicianRecommendationService service;

    public TechnicianRecommendationController(TechnicianRecommendationService service) {
        this.service = service;
    }

    @GetMapping
    public TechnicianRecommendationService.RecommendationView get(@AuthenticationPrincipal SecurityUser actor,
                                                                  @PathVariable long ticketId) {
        return service.get(actor, ticketId);
    }

    @PostMapping
    public ResponseEntity<TechnicianRecommendationService.RecommendationView> request(
            @AuthenticationPrincipal SecurityUser actor, @PathVariable long ticketId) {
        return ResponseEntity.accepted().body(service.request(actor, ticketId));
    }
}
