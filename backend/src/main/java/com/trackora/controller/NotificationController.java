package com.trackora.controller;

import com.trackora.dto.RegistryStateDto;
import com.trackora.service.RegistryStateService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final RegistryStateService registryStateService;

    public NotificationController(RegistryStateService registryStateService) {
        this.registryStateService = registryStateService;
    }

    /**
     * POST /api/notifications/{id}/read
     */
    @PostMapping("/{id}/read")
    public ResponseEntity<Map<String, Object>> markRead(
            @PathVariable String id,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        registryStateService.markNotificationRead(id, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of("state", state));
    }

    /**
     * POST /api/notifications/mark-all-read
     */
    @PostMapping("/mark-all-read")
    public ResponseEntity<Map<String, Object>> markAllRead(
            @RequestBody(required = false) Map<String, List<String>> body,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        List<String> ids = body != null && body.containsKey("ids") ? body.get("ids") : List.of();

        registryStateService.markAllNotificationsRead(ids, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of("state", state));
    }
}
