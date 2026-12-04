package com.trackora.service;

import com.trackora.dto.AuthResponse;
import com.trackora.dto.OtpChallengeResponseDto;
import com.trackora.dto.UserProfileResponse;
import com.trackora.model.ElectronicUnit;
import com.trackora.model.OtpChallenge;
import com.trackora.model.Role;
import com.trackora.model.User;
import com.trackora.repository.ElectronicUnitRepository;
import com.trackora.repository.OtpChallengeRepository;
import com.trackora.security.JwtTokenProvider;
import org.springframework.core.env.Environment;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class CustomerAuthService {

    private static final String LOGIN_PURPOSE = "customer_login";

    private final ElectronicUnitRepository electronicUnits;
    private final OtpChallengeRepository challenges;
    private final MongoTemplate mongo;
    private final JwtTokenProvider tokens;
    private final OtpService otpService;
    private final Environment environment;
    private final SecureRandom random = new SecureRandom();

    public CustomerAuthService(ElectronicUnitRepository electronicUnits, OtpChallengeRepository challenges,
                               MongoTemplate mongo, JwtTokenProvider tokens, OtpService otpService,
                               Environment environment) {
        this.electronicUnits = electronicUnits;
        this.challenges = challenges;
        this.mongo = mongo;
        this.tokens = tokens;
        this.otpService = otpService;
        this.environment = environment;
    }

    public OtpChallengeResponseDto requestOtp(String rawMobile) {
        requireDevelopmentOtp();
        if (!rawMobile.matches("[+0-9().\\s-]+") || !rawMobile.replaceAll("\\D", "").matches("(?:91)?[0-9]{10}")) {
            throw new IllegalArgumentException("Enter a 10-digit mobile number, optionally prefixed with +91.");
        }
        String mobile = OtpService.normalizeMobile(rawMobile);
        ElectronicUnit sale = findSale(mobile);
        String id = UUID.randomUUID().toString();
        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        Instant expiresAt = Instant.now().plusSeconds(300);
        challenges.save(new OtpChallenge(id, mobile, LOGIN_PURPOSE, sale.getId(), code, false, null, expiresAt));
        return new OtpChallengeResponseDto(id, OtpService.maskMobile(mobile), expiresAt.toString(), code);
    }

    public AuthResponse verifyOtp(String challengeId, String code) {
        requireDevelopmentOtp();
        Query challengeQuery = Query.query(Criteria.where("challengeId").is(challengeId)
                .and("purpose").is(LOGIN_PURPOSE)
                // Purchase OTPs record consent, even when their caller supplies the same purpose.
                .and("consentAccepted").is(false)
                .and("verified").is(false)
                .and("expiresAt").gt(Instant.now())
                .and("code").is(code));
        OtpChallenge challenge = mongo.findAndModify(challengeQuery, new Update().set("verified", true), OtpChallenge.class);
        if (challenge == null) {
            throw new BadCredentialsException("Invalid or expired login code. Request a new code if needed.");
        }

        String mobile = challenge.getMobile();
        ElectronicUnit sale = electronicUnits.findById(challenge.getTargetId())
                .filter(unit -> "registered".equalsIgnoreCase(unit.getStatus()) && mobile.equals(unit.getCustomerMobile()))
                .orElseThrow(() -> new BadCredentialsException("The electronic purchase no longer matches this login."));
        String userId = "customer-" + UUID.nameUUIDFromBytes(mobile.getBytes(StandardCharsets.UTF_8));
        // The stable ID and atomic upsert keep simultaneous valid logins on the same account.
        User user = mongo.findAndModify(Query.query(Criteria.where("id").is(userId)),
                new Update().setOnInsert("role", Role.CUSTOMER)
                        .setOnInsert("mobileNumber", mobile)
                        .setOnInsert("name", sale.getCustomerName() == null ? "Customer" : sale.getCustomerName())
                        .setOnInsert("mobileVerified", true)
                        .setOnInsert("createdAt", Instant.now())
                        .setOnInsert("updatedAt", Instant.now()),
                FindAndModifyOptions.options().upsert(true).returnNew(true), User.class);
        if (user == null || user.getRole() != Role.CUSTOMER || !mobile.equals(user.getMobileNumber())) {
            throw new BadCredentialsException("Unable to sign in to the Customer account.");
        }
        return new AuthResponse(tokens.generateToken(user), UserProfileResponse.fromUser(user));
    }

    private ElectronicUnit findSale(String mobile) {
        return electronicUnits.findByCustomerMobileOrderByCreatedAtDesc(mobile).stream()
                .filter(unit -> "registered".equalsIgnoreCase(unit.getStatus()))
                .findFirst()
                .orElseThrow(() -> new BadCredentialsException("No registered electronic purchase found for this number."));
    }

    private void requireDevelopmentOtp() {
        if (!environment.matchesProfiles("development") || !otpService.isDemoOtpEnabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Customer login verification is unavailable.");
        }
    }
}
