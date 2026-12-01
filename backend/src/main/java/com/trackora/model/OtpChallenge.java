package com.trackora.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * MongoDB document representing an OTP challenge for customer or shopkeeper verification.
 * Supports TTL auto-expiration.
 */
@Document(collection = "otp_challenges")
public class OtpChallenge {

    @Id
    private String challengeId;

    @Indexed
    private String mobile;

    private String purpose;

    @Indexed
    private String targetId;

    // 6-digit OTP code
    private String code;

    private boolean consentAccepted;

    private String consentText;

    private Instant createdAt = Instant.now();

    @Indexed(expireAfterSeconds = 0)
    private Instant expiresAt;

    private boolean verified = false;

    public OtpChallenge() {
    }

    public OtpChallenge(String challengeId, String mobile, String purpose, String targetId, String code,
                        boolean consentAccepted, String consentText, Instant expiresAt) {
        this.challengeId = challengeId;
        this.mobile = mobile;
        this.purpose = purpose;
        this.targetId = targetId;
        this.code = code;
        this.consentAccepted = consentAccepted;
        this.consentText = consentText;
        this.createdAt = Instant.now();
        this.expiresAt = expiresAt;
        this.verified = false;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public void setChallengeId(String challengeId) {
        this.challengeId = challengeId;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public String getTargetId() {
        return targetId;
    }

    public void setTargetId(String targetId) {
        this.targetId = targetId;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public boolean isConsentAccepted() {
        return consentAccepted;
    }

    public void setConsentAccepted(boolean consentAccepted) {
        this.consentAccepted = consentAccepted;
    }

    public String getConsentText() {
        return consentText;
    }

    public void setConsentText(String consentText) {
        this.consentText = consentText;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }
}
