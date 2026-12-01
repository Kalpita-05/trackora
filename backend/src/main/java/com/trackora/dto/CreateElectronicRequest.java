package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateElectronicRequest(
    @NotBlank(message = "Product name is required")
    String name,

    @NotBlank(message = "Brand is required")
    String brand,

    @NotBlank(message = "Model number is required")
    String modelNumber,

    String sku,

    @NotBlank(message = "Serial number is required")
    String serialNumber,

    String manufacturerName,
    String manufacturingFacility,

    @NotBlank(message = "Manufacturing date is required")
    String manufacturingDate,

    @NotNull(message = "Warranty months is required")
    @Positive(message = "Warranty months must be positive")
    Integer warrantyMonths,

    String coverageType,
    String warrantyTerms
) {}
