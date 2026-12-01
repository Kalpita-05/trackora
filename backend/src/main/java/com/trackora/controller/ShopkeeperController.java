package com.trackora.controller;

import com.trackora.dto.AdjustStockPayload;
import com.trackora.dto.ClaimBatchPayload;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.RegistryStateDto;
import com.trackora.service.RegistryStateService;
import com.trackora.service.ShopkeeperService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/shopkeeper")
@PreAuthorize("hasRole('SHOPKEEPER')")
public class ShopkeeperController {

    private final ShopkeeperService shopkeeperService;
    private final RegistryStateService registryStateService;

    public ShopkeeperController(
            ShopkeeperService shopkeeperService,
            RegistryStateService registryStateService) {
        this.shopkeeperService = shopkeeperService;
        this.registryStateService = registryStateService;
    }

    /**
     * POST /api/shopkeeper/batches/{batchId}/claim
     * One-tap atomic consent claim for a durable batch (Requirement 6).
     */
    @PostMapping("/batches/{batchId}/claim")
    public ResponseEntity<Map<String, Object>> claimBatch(
            @PathVariable String batchId,
            @RequestBody(required = false) ClaimBatchPayload payload,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        ClaimBatchPayload safePayload = payload != null ? payload : new ClaimBatchPayload(true, "Consent confirmed.");

        DurableBatchDto batch = shopkeeperService.claimBatch(batchId, safePayload, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of(
                "batch", batch,
                "state", state
        ));
    }

    /**
     * PATCH /api/shopkeeper/batches/{batchId}/stock
     * Atomic stock update via delta, bounded between 0 and initialQuantity (Requirement 6).
     */
    @PatchMapping("/batches/{batchId}/stock")
    public ResponseEntity<Map<String, Object>> adjustStock(
            @PathVariable String batchId,
            @RequestBody AdjustStockPayload payload,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        DurableBatchDto batch = shopkeeperService.adjustStock(batchId, payload, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of(
                "batch", batch,
                "state", state
        ));
    }
}
