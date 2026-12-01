package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;

public record ShopkeeperOtpRequest(
    @NotBlank(message = "Mobile number is required.")
    String mobile
) {}
