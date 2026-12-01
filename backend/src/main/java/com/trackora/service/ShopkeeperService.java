package com.trackora.service;

import com.trackora.dto.AdjustStockPayload;
import com.trackora.dto.BatchUnitDto;
import com.trackora.dto.ClaimBatchPayload;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.VerifyOtpBatchPayload;
import com.trackora.model.Batch;
import com.trackora.model.OtpChallenge;
import com.trackora.model.User;
import com.trackora.repository.BatchRepository;
import com.trackora.repository.BatchUnitRepository;
import com.trackora.repository.OtpChallengeRepository;
import com.trackora.repository.UserRepository;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ShopkeeperService {

    private final BatchRepository batchRepository;
    private final BatchUnitRepository batchUnitRepository;
    private final UserRepository userRepository;
    private final OtpChallengeRepository otpChallengeRepository;
    private final MongoTemplate mongoTemplate;

    public ShopkeeperService(
            BatchRepository batchRepository,
            BatchUnitRepository batchUnitRepository,
            UserRepository userRepository,
            OtpChallengeRepository otpChallengeRepository,
            MongoTemplate mongoTemplate) {
        this.batchRepository = batchRepository;
        this.batchUnitRepository = batchUnitRepository;
        this.userRepository = userRepository;
        this.otpChallengeRepository = otpChallengeRepository;
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Atomically claims a batch with one-tap consent confirmation (Requirement 6).
     * Prevents race conditions where two shopkeepers could both claim the same batch.
     */
    public DurableBatchDto claimBatch(String batchId, ClaimBatchPayload payload, String shopkeeperUserId) {
        if (!payload.consentAccepted()) {
            throw new IllegalArgumentException("Consent confirmation is required to link this batch.");
        }

        User shopkeeper = userRepository.findById(shopkeeperUserId)
                .orElseThrow(() -> new IllegalArgumentException("Shopkeeper profile not found."));

        Instant now = Instant.now();
        String shopName = shopkeeper.getShopName() != null && !shopkeeper.getShopName().isBlank()
                ? shopkeeper.getShopName()
                : shopkeeper.getName();

        // Atomic conditional update ensuring only unclaimed batches can be linked
        Query query = new Query(Criteria.where("id").is(batchId).and("status").is("at_manufacturer"));
        Update update = new Update()
                .set("status", "in_shopkeeper_inventory")
                .set("shopkeeperId", shopkeeper.getId())
                .set("shopkeeperMobile", shopkeeper.getMobileNumber())
                .set("shopkeeperName", shopName)
                .set("linkedAt", now)
                .set("consentTimestamp", now);

        Batch updated = mongoTemplate.findAndModify(
                query,
                update,
                FindAndModifyOptions.options().returnNew(true),
                Batch.class
        );

        if (updated == null) {
            // Check if batch even exists or was already claimed
            Batch existing = batchRepository.findById(batchId).orElse(null);
            if (existing == null) {
                throw new IllegalArgumentException("Batch not found for id: " + batchId);
            }
            throw new IllegalStateException("Batch " + existing.getBatchNumber() + " has already been claimed by another shopkeeper.");
        }

        List<BatchUnitDto> units = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(batchId).stream()
                .map(BatchUnitDto::fromEntity)
                .toList();

        return DurableBatchDto.fromEntity(updated, units);
    }

    /**
     * Backward-compatible OTP verification and batch linking.
     */
    public DurableBatchDto verifyOtpAndLinkBatch(VerifyOtpBatchPayload payload, String shopkeeperUserId) {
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
        if (!challenge.getTargetId().equals(payload.batchId()) || !"batch_linking".equals(challenge.getPurpose())) {
            throw new IllegalArgumentException("OTP challenge does not match this batch.");
        }

        ClaimBatchPayload claimPayload = new ClaimBatchPayload(true, challenge.getConsentText());
        DurableBatchDto result = claimBatch(payload.batchId(), claimPayload, shopkeeperUserId);

        challenge.setVerified(true);
        otpChallengeRepository.save(challenge);

        return result;
    }

    /**
     * Atomically adjusts batch stock via delta (Requirement 6).
     * Bounded server-side between 0 and initialQuantity.
     */
    public DurableBatchDto adjustStock(String batchId, AdjustStockPayload payload, String shopkeeperUserId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new IllegalArgumentException("Batch not found for id: " + batchId));

        if (batch.getShopkeeperId() != null && !batch.getShopkeeperId().equals(shopkeeperUserId)) {
            throw new AccessDeniedException("Unauthorized to modify stock for this batch.");
        }

        int targetDelta;
        if (payload.delta() != null) {
            targetDelta = payload.delta();
        } else if (payload.remainingQuantity() != null) {
            targetDelta = payload.remainingQuantity() - batch.getRemainingQuantity();
        } else {
            throw new IllegalArgumentException("Either delta or remainingQuantity must be provided.");
        }

        int maxQty = batch.getInitialQuantity();
        int newQty = Math.max(0, Math.min(maxQty, batch.getRemainingQuantity() + targetDelta));

        Query query = new Query(Criteria.where("id").is(batchId));
        Update update = new Update().set("remainingQuantity", newQty);

        Batch updated = mongoTemplate.findAndModify(
                query,
                update,
                FindAndModifyOptions.options().returnNew(true),
                Batch.class
        );

        List<BatchUnitDto> units = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(batchId).stream()
                .map(BatchUnitDto::fromEntity)
                .toList();

        return DurableBatchDto.fromEntity(updated != null ? updated : batch, units);
    }
}
