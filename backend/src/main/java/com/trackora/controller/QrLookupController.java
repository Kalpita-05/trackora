package com.trackora.controller;

import com.trackora.dto.PublicScanResponse;
import com.trackora.dto.QrLookupResponse;
import com.trackora.service.QrLookupService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
public class QrLookupController {

    private final QrLookupService qrLookupService;

    // Rate limiter: max 60 public scan requests per minute per IP (Requirement 4)
    private static final int MAX_REQUESTS_PER_MINUTE = 60;
    private final ConcurrentHashMap<String, RequestCounter> rateLimiters = new ConcurrentHashMap<>();

    private static class RequestCounter {
        long windowStart = System.currentTimeMillis();
        AtomicInteger count = new AtomicInteger(0);

        boolean allow() {
            long now = System.currentTimeMillis();
            if (now - windowStart > 60_000) {
                synchronized (this) {
                    if (now - windowStart > 60_000) {
                        windowStart = now;
                        count.set(0);
                    }
                }
            }
            return count.incrementAndGet() <= MAX_REQUESTS_PER_MINUTE;
        }
    }

    public QrLookupController(QrLookupService qrLookupService) {
        this.qrLookupService = qrLookupService;
    }

    /**
     * POST /api/qr/lookup
     * In-app authenticated lookup for shopkeepers (Requirement 5).
     * Accepts only the exact ID or full URL.
     */
    @PostMapping("/api/qr/lookup")
    public ResponseEntity<QrLookupResponse> inAppLookup(@RequestBody Map<String, String> body, Authentication authentication) {
        String input = body.get("id");
        if (input == null || input.isBlank()) {
            input = body.get("qrCode");
        }
        QrLookupResponse response = qrLookupService.lookup(input);
        String serialNumber = body.get("serialNumber");
        if (!response.found() && serialNumber != null && !serialNumber.isBlank()
                && authentication != null && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "ROLE_SHOPKEEPER".equals(authority.getAuthority()))) {
            response = qrLookupService.lookupShopkeeperSerial(serialNumber, authentication.getName());
        }
        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/public/scan/{id}
     * Public scan data endpoint used by frontend public page (Requirement 4).
     * Rate-limited; strictly omits customer and shopkeeper personal info.
     */
    @GetMapping("/api/public/scan/{id}")
    public ResponseEntity<PublicScanResponse> publicScan(
            @PathVariable String id,
            HttpServletRequest request) {

        if (!checkRateLimit(request)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new PublicScanResponse(false, null, null, null, null, null, null, false, null, null, "Too many requests. Please try again later."));
        }

        PublicScanResponse response = qrLookupService.lookupPublic(id);
        if (!response.found()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }
        return ResponseEntity.ok(response);
    }

    /**
     * Direct URL scan handlers: /q/{id}, /b/{id}, /v/{id} (Requirement 1 & 4).
     */
    @GetMapping({"/q/{id}", "/b/{id}", "/v/{id}"})
    public ResponseEntity<PublicScanResponse> handleDirectQrScan(
            @PathVariable String id,
            HttpServletRequest request) {
        return publicScan(id, request);
    }

    private boolean checkRateLimit(HttpServletRequest request) {
        String clientIp = request.getHeader("X-Forwarded-For");
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = request.getRemoteAddr();
        }
        RequestCounter counter = rateLimiters.computeIfAbsent(clientIp, k -> new RequestCounter());
        return counter.allow();
    }
}
