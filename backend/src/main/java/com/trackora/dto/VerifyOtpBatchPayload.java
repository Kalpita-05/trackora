package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyOtpBatchPayload(
    @NotBlank(message = "Challenge ID is required")
    String challengeId,

    @NotBlank(message = "OTP code is required")
    String otpCode,

    @NotBlank(message = "Batch ID is required")
    String batchId,

    @NotBlank(message = "Shopkeeper mobile is required")
    String shopkeeperMobile,

    String shopkeeperName
) {}
