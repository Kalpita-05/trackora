package com.trackora.dto;

public record QrLookupResponse(
    boolean found,
    String category,
    String matchType,
    ElectronicProductDto electronicProduct,
    DurableBatchDto durableBatch,
    BatchUnitDto matchedUnitQr,
    String error
) {
    public static QrLookupResponse notFound(String message) {
        return new QrLookupResponse(false, null, null, null, null, null, message);
    }

    public static QrLookupResponse electronic(ElectronicProductDto product) {
        return new QrLookupResponse(true, "electronic", "electronic_unit", product, null, null, null);
    }

    public static QrLookupResponse batch(DurableBatchDto batch) {
        return new QrLookupResponse(true, "durable", "durable_batch", null, batch, null, null);
    }

    public static QrLookupResponse unit(DurableBatchDto parentBatch, BatchUnitDto unit) {
        return new QrLookupResponse(true, "durable", "durable_unit", null, parentBatch, unit, null);
    }
}
