package com.trackora.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Registration request payload for Manufacturer accounts.
 */
public record ManufacturerRegisterRequest(
    @NotBlank(message = "Company name is required")
    String companyName,

    @NotBlank(message = "Representative name is required")
    String representativeName,

    @NotBlank(message = "Business email is required")
    @Email(message = "Valid email address is required")
    String email,

    @NotBlank(message = "Mobile number is required")
    String mobileNumber,

    @NotBlank(message = "Password is required")
    @Size(min = 6, message = "Password must be at least 6 characters long")
    String password,

    String gstin
) {}
