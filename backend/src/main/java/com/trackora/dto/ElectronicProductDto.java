package com.trackora.dto;

import com.trackora.model.ElectronicUnit;

public record ElectronicProductDto(
    String id,
    String qrCode,
    String name,
    String brand,
    String modelNumber,
    String sku,
    String serialNumber,
    String manufacturerName,
    String manufacturingFacility,
    String manufacturingDate,
    int warrantyMonths,
    String coverageType,
    String warrantyTerms,
    String createdAt,
    String status,
    String registeredVia,
    String shopkeeperMobile,
    String shopkeeperName,
    String customerMobile,
    String customerName,
    String purchaseDate,
    String warrantyExpiryDate,
    String warrantyCardNumber,
    String otpVerifiedAt,
    String consentTimestamp
) {
    public static ElectronicProductDto fromEntity(ElectronicUnit unit) {
        return new ElectronicProductDto(
            unit.getId(),
            unit.getQrCode(),
            unit.getName(),
            unit.getBrand(),
            unit.getModelNumber(),
            unit.getSku(),
            unit.getSerialNumber(),
            unit.getManufacturerName(),
            unit.getManufacturingFacility(),
            unit.getManufacturingDate(),
            unit.getWarrantyMonths(),
            unit.getCoverageType(),
            unit.getWarrantyTerms(),
            unit.getCreatedAt() != null ? unit.getCreatedAt().toString() : null,
            unit.getStatus(),
            unit.getRegisteredVia(),
            unit.getShopkeeperMobile(),
            unit.getShopkeeperName(),
            unit.getCustomerMobile(),
            unit.getCustomerName(),
            unit.getPurchaseDate(),
            unit.getWarrantyExpiryDate(),
            unit.getWarrantyCardNumber(),
            unit.getOtpVerifiedAt() != null ? unit.getOtpVerifiedAt().toString() : null,
            unit.getConsentTimestamp() != null ? unit.getConsentTimestamp().toString() : null
        );
    }
}
