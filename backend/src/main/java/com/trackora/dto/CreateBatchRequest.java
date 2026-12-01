package com.trackora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateBatchRequest(
    @NotBlank(message = "Product name is required")
    String productName,

    @NotBlank(message = "Brand is required")
    String brand,

    String productType,
    String sku,

    @NotBlank(message = "Batch number is required")
    String batchNumber,

    String manufacturerName,

    @NotBlank(message = "Manufacturing date is required")
    String manufacturingDate,

    @NotBlank(message = "Expiry date is required")
    String expiryDate,

    @NotNull(message = "Initial quantity is required")
    @Positive(message = "Initial quantity must be positive")
    Integer initialQuantity,

    Integer lowStockThreshold,
    String unitLabel,
    Integer generateUnitQrCount
) {}
