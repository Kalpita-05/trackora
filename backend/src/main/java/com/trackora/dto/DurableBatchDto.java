package com.trackora.dto;

import com.trackora.model.Batch;

import java.util.List;

public record DurableBatchDto(
    String id,
    String qrCode,
    String productName,
    String brand,
    String productType,
    String sku,
    String batchNumber,
    String manufacturerName,
    String manufacturingDate,
    String expiryDate,
    int initialQuantity,
    int remainingQuantity,
    int lowStockThreshold,
    String unitLabel,
    List<BatchUnitDto> unitQrCodes,
    String createdAt,
    String status,
    String shopkeeperMobile,
    String shopkeeperName,
    String linkedAt,
    String otpVerifiedAt,
    String consentTimestamp
) {
    public static DurableBatchDto fromEntity(Batch batch, List<BatchUnitDto> units) {
        return new DurableBatchDto(
            batch.getId(),
            batch.getQrCode(),
            batch.getProductName(),
            batch.getBrand(),
            batch.getProductType(),
            batch.getSku(),
            batch.getBatchNumber(),
            batch.getManufacturerName(),
            batch.getManufacturingDate(),
            batch.getExpiryDate(),
            batch.getInitialQuantity(),
            batch.getRemainingQuantity(),
            batch.getLowStockThreshold(),
            batch.getUnitLabel(),
            units != null ? units : List.of(),
            batch.getCreatedAt() != null ? batch.getCreatedAt().toString() : null,
            batch.getStatus(),
            batch.getShopkeeperMobile(),
            batch.getShopkeeperName(),
            batch.getLinkedAt() != null ? batch.getLinkedAt().toString() : null,
            batch.getOtpVerifiedAt() != null ? batch.getOtpVerifiedAt().toString() : null,
            batch.getConsentTimestamp() != null ? batch.getConsentTimestamp().toString() : null
        );
    }
}
