package com.trackora.service;

import com.trackora.dto.ElectronicProductDto;
import com.trackora.dto.OtpChallengeResponseDto;
import com.trackora.dto.OtpRequestPayload;
import com.trackora.dto.VerifyOtpElectronicPayload;
import com.trackora.model.ElectronicUnit;
import com.trackora.model.OtpChallenge;
import com.trackora.model.User;
import com.trackora.repository.ElectronicUnitRepository;
import com.trackora.repository.OtpChallengeRepository;
import com.trackora.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;

@Service
public class OtpService {

    private final OtpChallengeRepository otpChallengeRepository;
    private final ElectronicUnitRepository electronicUnitRepository;
    private final UserRepository userRepository;
    private final boolean demoOtpEnabled;
    private final SecureRandom random = new SecureRandom();

    public OtpService(
            OtpChallengeRepository otpChallengeRepository,
            ElectronicUnitRepository electronicUnitRepository,
            UserRepository userRepository,
            @Value("${trackora.demo-otp.enabled:true}") boolean demoOtpEnabled) {
        this.otpChallengeRepository = otpChallengeRepository;
        this.electronicUnitRepository = electronicUnitRepository;
        this.userRepository = userRepository;
        this.demoOtpEnabled = demoOtpEnabled;
    }

    public boolean isDemoOtpEnabled() {
        return demoOtpEnabled;
    }

    /**
     * Issues a time-limited OTP challenge with explicit consent.
     * In production, the raw OTP is never returned to the browser (Requirement 7).
     */
    public OtpChallengeResponseDto requestOtp(OtpRequestPayload payload) {
        if (!payload.consentAccepted()) {
            throw new IllegalArgumentException("Explicit user consent is required before requesting an OTP.");
        }

        String rawMobile = payload.mobile() != null ? payload.mobile().trim() : "";
        String normalizedMobile = normalizeMobile(rawMobile);
        if (normalizedMobile.replaceAll("\\D", "").length() < 10) {
            throw new IllegalArgumentException("Please enter a valid 10-digit mobile number.");
        }

        // Generate 6-digit random code
        String code = String.format("%06d", random.nextInt(1_000_000));
        String challengeId = "OTP-" + System.currentTimeMillis() + "-" + (100 + random.nextInt(900));
        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(5 * 60); // 5 minutes

        OtpChallenge challenge = new OtpChallenge(
                challengeId,
                normalizedMobile,
                payload.purpose(),
                payload.targetId(),
                code,
                true,
                payload.consentText() != null ? payload.consentText() : "User consented to OTP verification.",
                expiresAt
        );
        otpChallengeRepository.save(challenge);

        // Prominent simulated SMS console dispatch
        System.out.println("\n================================================================================");
        System.out.printf("[TRACKORA SMS GATEWAY] >>> Outgoing SMS Dispatched to: %s%n", normalizedMobile);
        System.out.printf("[TRACKORA SMS GATEWAY] >>> Verification OTP: [ %s ] (Valid for 5 minutes)%n", code);
        System.out.printf("[TRACKORA SMS GATEWAY] >>> Purpose: %s | Target: %s%n", payload.purpose(), payload.targetId());
        System.out.println("================================================================================\n");

        // Requirement 7: OTP is never returned to the browser in production.
        String returnedOtp = demoOtpEnabled ? code : null;

        return new OtpChallengeResponseDto(
                challengeId,
                maskMobile(normalizedMobile),
                expiresAt.toString(),
                returnedOtp
        );
    }

    /**
     * Verifies OTP and registers an electronic unit.
     * Guarantees a unit cannot be registered twice (Requirement 7).
     */
    public ElectronicProductDto verifyOtpAndRegisterElectronic(
            VerifyOtpElectronicPayload payload,
            String shopkeeperUserId) {

        User shopkeeper = userRepository.findById(shopkeeperUserId)
                .orElseThrow(() -> new IllegalArgumentException("Shopkeeper profile not found."));

        OtpChallenge challenge = otpChallengeRepository.findByChallengeId(payload.challengeId())
                .orElseThrow(() -> new IllegalArgumentException("OTP challenge session not found."));

        if (!challenge.isConsentAccepted()) {
            throw new IllegalArgumentException("Consent verification failed.");
        }
        if (challenge.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("OTP has expired. Please request a new code.");
        }
        if (!challenge.getCode().equals(payload.otpCode().trim())) {
            throw new IllegalArgumentException("Invalid 6-digit OTP code.");
        }

        String targetId = payload.unitId() != null && !payload.unitId().isBlank()
                ? payload.unitId().trim()
                : (payload.productId() != null ? payload.productId().trim() : null);

        if (targetId == null || !challenge.getTargetId().equals(targetId)) {
            throw new IllegalArgumentException("OTP challenge does not match this product.");
        }

        ElectronicUnit unit = electronicUnitRepository.findById(targetId)
                .orElseThrow(() -> new IllegalArgumentException("Electronic product not found for id: " + targetId));

        // Requirement 7: A unit cannot be registered twice
        if ("registered".equalsIgnoreCase(unit.getStatus())) {
            throw new IllegalStateException("This electronic product is already registered and cannot be registered twice.");
        }

        LocalDate today = LocalDate.now();
        String purchaseDateStr = today.toString();
        String expiryDateStr = today.plusMonths(unit.getWarrantyMonths()).toString();
        Instant now = Instant.now();

        String shopName = shopkeeper.getShopName() != null && !shopkeeper.getShopName().isBlank()
                ? shopkeeper.getShopName()
                : shopkeeper.getName();

        unit.setStatus("registered");
        unit.setRegisteredVia("shopkeeper_assisted");
        unit.setCustomerMobile(normalizeMobile(payload.customerMobile()));
        unit.setCustomerName(payload.customerName() != null && !payload.customerName().isBlank()
                ? payload.customerName().trim()
                : "Verified Customer");
        unit.setShopkeeperId(shopkeeper.getId());
        unit.setShopkeeperMobile(shopkeeper.getMobileNumber());
        unit.setShopkeeperName(shopName);
        unit.setPurchaseDate(purchaseDateStr);
        unit.setWarrantyExpiryDate(expiryDateStr);
        unit.setWarrantyCardNumber("WC-" + unit.getId());
        unit.setOtpVerifiedAt(now);
        unit.setConsentTimestamp(challenge.getCreatedAt());

        ElectronicUnit savedUnit = electronicUnitRepository.save(unit);

        challenge.setVerified(true);
        otpChallengeRepository.save(challenge);

        return ElectronicProductDto.fromEntity(savedUnit);
    }

    public static String normalizeMobile(String mobile) {
        String digits = mobile.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "+91 " + digits.substring(0, 5) + " " + digits.substring(5);
        }
        if (digits.length() > 10 && digits.startsWith("91")) {
            String local = digits.substring(2, 12);
            return "+91 " + local.substring(0, 5) + " " + local.substring(5);
        }
        return mobile.trim();
    }

    public static String maskMobile(String mobile) {
        String normalized = normalizeMobile(mobile);
        if (normalized.length() < 6) return normalized;
        return normalized.substring(0, 4) + "••••" + normalized.substring(normalized.length() - 4);
    }
}
