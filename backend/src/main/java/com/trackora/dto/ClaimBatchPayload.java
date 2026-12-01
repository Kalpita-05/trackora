package com.trackora.dto;

public record ClaimBatchPayload(
    boolean consentAccepted,
    String consentText
) {}
