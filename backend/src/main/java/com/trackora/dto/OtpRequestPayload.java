package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record OtpRequestPayload(
    @NotBlank(message = "Mobile number is required")
    String mobile,

    @NotBlank(message = "Purpose is required")
    String purpose,

    @NotBlank(message = "Target ID is required")
    String targetId,

    @NotNull(message = "Consent status is required")
    Boolean consentAccepted,

    String consentText
) {}
