package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;

public record ShopkeeperOtpVerifyRequest(
    @NotBlank(message = "Challenge ID is required.")
    String challengeId,

    @NotBlank(message = "OTP code is required.")
    String otpCode
) {}
