package com.trackora.dto;

public record OtpChallengeResponseDto(
    String challengeId,
    String maskedMobile,
    String expiresAt,
    String demoOtp
) {}
