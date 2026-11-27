package com.trackora.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Registration request payload for Shopkeeper accounts.
 */
public record ShopkeeperRegisterRequest(
    @NotBlank(message = "Shop name is required")
    String shopName,

    @NotBlank(message = "Owner name is required")
    String ownerName,

    @NotBlank(message = "Email address is required")
    @Email(message = "Valid email address is required")
    String email,

    @NotBlank(message = "Mobile number is required")
    String mobileNumber,

    @NotBlank(message = "Shop address is required")
    String shopAddress,

    @NotBlank(message = "Password is required")
    @Size(min = 6, message = "Password must be at least 6 characters long")
    String password,

    String gstin
) {}
