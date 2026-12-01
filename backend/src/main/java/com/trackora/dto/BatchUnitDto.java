package com.trackora.dto;

import com.trackora.model.BatchUnit;

public record BatchUnitDto(
    String id,
    String qrCode,
    int unitIndex,
    String createdAt
) {
    public static BatchUnitDto fromEntity(BatchUnit unit) {
        return new BatchUnitDto(
            unit.getId(),
            unit.getQrCode(),
            unit.getUnitIndex(),
            unit.getCreatedAt() != null ? unit.getCreatedAt().toString() : null
        );
    }
}
