package com.trackora.dto;

public record PublicScanResponse(
    boolean found,
    String type,
    String productName,
    String brand,
    String batchNumber,
    String manufacturingDate,
    String expiryDate,
    boolean genuine,
    Integer warrantyMonths,
    Boolean registered,
    String message
) {
    public static PublicScanResponse notRecognised() {
        return new PublicScanResponse(
            false,
            null,
            null,
            null,
            null,
            null,
            null,
            false,
            null,
            null,
            "Product or QR code not recognized."
        );
    }

    public static PublicScanResponse forElectronic(
        String productName,
        String brand,
        String manufacturingDate,
        int warrantyMonths,
        boolean registered
    ) {
        return new PublicScanResponse(
            true,
            "electronic",
            productName,
            brand,
            null,
            manufacturingDate,
            null,
            true,
            warrantyMonths,
            registered,
            "Genuine product verified."
        );
    }

    public static PublicScanResponse forBatch(
        String productName,
        String brand,
        String batchNumber,
        String manufacturingDate,
        String expiryDate
    ) {
        return new PublicScanResponse(
            true,
            "batch",
            productName,
            brand,
            batchNumber,
            manufacturingDate,
            expiryDate,
            true,
            null,
            null,
            "Genuine batch verified."
        );
    }

    public static PublicScanResponse forBatchUnit(
        String productName,
        String brand,
        String batchNumber,
        String manufacturingDate,
        String expiryDate
    ) {
        return new PublicScanResponse(
            true,
            "batch_unit",
            productName,
            brand,
            batchNumber,
            manufacturingDate,
            expiryDate,
            true,
            null,
            null,
            "Genuine batch unit verified."
        );
    }
}
