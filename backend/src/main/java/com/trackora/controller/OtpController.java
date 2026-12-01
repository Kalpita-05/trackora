package com.trackora.controller;

import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.ElectronicProductDto;
import com.trackora.dto.OtpChallengeResponseDto;
import com.trackora.dto.OtpRequestPayload;
import com.trackora.dto.RegistryStateDto;
import com.trackora.dto.VerifyOtpBatchPayload;
import com.trackora.dto.VerifyOtpElectronicPayload;
import com.trackora.service.OtpService;
import com.trackora.service.RegistryStateService;
import com.trackora.service.ShopkeeperService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/otp")
public class OtpController {

    private final OtpService otpService;
    private final ShopkeeperService shopkeeperService;
    private final RegistryStateService registryStateService;

    public OtpController(
            OtpService otpService,
            ShopkeeperService shopkeeperService,
            RegistryStateService registryStateService) {
        this.otpService = otpService;
        this.shopkeeperService = shopkeeperService;
        this.registryStateService = registryStateService;
    }

    /**
     * POST /api/otp/request
     * Issues an OTP challenge. In production, raw OTP is never returned (Requirement 7).
     */
    @PostMapping("/request")
    public ResponseEntity<OtpChallengeResponseDto> requestOtp(@Valid @RequestBody OtpRequestPayload payload) {
        OtpChallengeResponseDto response = otpService.requestOtp(payload);
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/otp/verify-electronic
     * Registers an electronic unit with customer OTP. A unit cannot be registered twice (Requirement 7).
     */
    @PostMapping("/verify-electronic")
    @PreAuthorize("hasRole('SHOPKEEPER')")
    public ResponseEntity<Map<String, Object>> verifyOtpElectronic(
            @Valid @RequestBody VerifyOtpElectronicPayload payload,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        ElectronicProductDto product = otpService.verifyOtpAndRegisterElectronic(payload, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of(
                "product", product,
                "state", state
        ));
    }

    /**
     * POST /api/otp/verify-batch
     * Backward-compatible OTP verification for batch linking.
     */
    @PostMapping("/verify-batch")
    @PreAuthorize("hasRole('SHOPKEEPER')")
    public ResponseEntity<Map<String, Object>> verifyOtpBatch(
            @Valid @RequestBody VerifyOtpBatchPayload payload,
            Authentication authentication) {

        String userId = (String) authentication.getPrincipal();
        DurableBatchDto batch = shopkeeperService.verifyOtpAndLinkBatch(payload, userId);
        RegistryStateDto state = registryStateService.getRegistryStateForUser(userId);

        return ResponseEntity.ok(Map.of(
                "batch", batch,
                "state", state
        ));
    }
}
