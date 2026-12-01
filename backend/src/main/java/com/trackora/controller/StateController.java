package com.trackora.controller;

import com.trackora.dto.RegistryStateDto;
import com.trackora.service.RegistryStateService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/state")
public class StateController {

    private final RegistryStateService registryStateService;

    public StateController(RegistryStateService registryStateService) {
        this.registryStateService = registryStateService;
    }

    /**
     * GET /api/state
     * Returns registry state filtered strictly to the authenticated user's records (Requirement 8).
     */
    @GetMapping
    public ResponseEntity<RegistryStateDto> getState(Authentication authentication) {
        String userId = (String) authentication.getPrincipal();
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);
        return ResponseEntity.ok(state);
    }
}
