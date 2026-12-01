package com.trackora.controller;

import com.trackora.dto.BatchUnitDto;
import com.trackora.dto.CreateBatchRequest;
import com.trackora.dto.CreateElectronicRequest;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.ElectronicProductDto;
import com.trackora.dto.RegistryStateDto;
import com.trackora.service.ManufacturerService;
import com.trackora.service.RegistryStateService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manufacturer")
@PreAuthorize("hasRole('MANUFACTURER')")
public class ManufacturerController {

    private final ManufacturerService manufacturerService;
    private final RegistryStateService registryStateService;

    public ManufacturerController(
            ManufacturerService manufacturerService,
            RegistryStateService registryStateService) {
        this.manufacturerService = manufacturerService;
        this.registryStateService = registryStateService;
    }

    /**
     * POST /api/manufacturer/electronics
     * Creates an individual electronic product and issues its unique unit QR.
     */
    @PostMapping("/electronics")
    public ResponseEntity<Map<String, Object>> createElectronicProduct(
            @Valid @RequestBody CreateElectronicRequest request,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        ElectronicProductDto product = manufacturerService.createElectronicProduct(request, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "product", product,
                "state", state
        ));
    }

    /**
     * POST /api/manufacturer/batches
     * Creates a durable batch and bulk-generates N unit QR records (Requirement 3).
     */
    @PostMapping("/batches")
    public ResponseEntity<Map<String, Object>> createDurableBatch(
            @Valid @RequestBody CreateBatchRequest request,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        DurableBatchDto batch = manufacturerService.createDurableBatch(request, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "batch", batch,
                "state", state
        ));
    }

    /**
     * POST /api/manufacturer/batches/{batchId}/unit-qr
     * Generates additional unit QRs for an existing batch.
     */
    @PostMapping("/batches/{batchId}/unit-qr")
    public ResponseEntity<Map<String, Object>> generateAdditionalUnitQrs(
            @PathVariable String batchId,
            @RequestBody(required = false) Map<String, Integer> body,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        int count = body != null && body.containsKey("count") ? body.get("count") : 1;

        DurableBatchDto batch = manufacturerService.addUnitQrsToBatch(batchId, count, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of(
                "batch", batch,
                "state", state
        ));
    }

    /**
     * GET /api/manufacturer/batches/{batchId}/units
     * Returns all unit QRs for printing or downloading (Requirement 3).
     */
    @GetMapping("/batches/{batchId}/units")
    public ResponseEntity<List<BatchUnitDto>> getBatchUnits(@PathVariable String batchId) {
        List<BatchUnitDto> units = manufacturerService.getBatchUnits(batchId);
        return ResponseEntity.ok(units);
    }
}
