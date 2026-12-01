package com.trackora.model;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * MongoDB document representing an individual unit linked to a parent batch (Requirement 3).
 * Stored in a separate collection from the Batch record, identified by a cryptographically
 * random URL-safe ID (Requirement 2).
 */
@Document(collection = "batch_units")
public class BatchUnit {

    @Id
    @Indexed(unique = true)
    private String id;

    // Full public URL: {PUBLIC_BASE_URL}/v/{id} (Requirement 1)
    private String qrCode;

    @Indexed
    private String batchId;

    private int unitIndex;

    private String expiryDate;

    @CreatedDate
    private Instant createdAt = Instant.now();

    public BatchUnit() {
    }

    public BatchUnit(String id, String qrCode, String batchId, int unitIndex, String expiryDate) {
        this.id = id;
        this.qrCode = qrCode;
        this.batchId = batchId;
        this.unitIndex = unitIndex;
        this.expiryDate = expiryDate;
        this.createdAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getQrCode() {
        return qrCode;
    }

    public void setQrCode(String qrCode) {
        this.qrCode = qrCode;
    }

    public String getBatchId() {
        return batchId;
    }

    public void setBatchId(String batchId) {
        this.batchId = batchId;
    }

    public int getUnitIndex() {
        return unitIndex;
    }

    public void setUnitIndex(int unitIndex) {
        this.unitIndex = unitIndex;
    }

    public String getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(String expiryDate) {
        this.expiryDate = expiryDate;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
