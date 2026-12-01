package com.trackora.repository;

import com.trackora.model.OtpChallenge;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OtpChallengeRepository extends MongoRepository<OtpChallenge, String> {

    Optional<OtpChallenge> findByChallengeId(String challengeId);

    Optional<OtpChallenge> findTopByMobileAndPurposeOrderByCreatedAtDesc(String mobile, String purpose);
}
