package com.trackora.dto;

public record AdjustStockPayload(
    Integer delta,
    Integer remainingQuantity
) {}
