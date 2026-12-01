package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyOtpElectronicPayload(
    @NotBlank(message = "Challenge ID is required")
    String challengeId,

    @NotBlank(message = "OTP code is required")
    String otpCode,

    String productId,
    String unitId,

    @NotBlank(message = "Customer mobile is required")
    String customerMobile,

    String customerName,
    String registeredVia,
    String shopkeeperMobile,
    String shopkeeperName
) {}
