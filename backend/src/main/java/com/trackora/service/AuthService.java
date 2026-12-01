package com.trackora.service;

import com.trackora.dto.AuthResponse;
import com.trackora.dto.LoginRequest;
import com.trackora.dto.ManufacturerRegisterRequest;
import com.trackora.dto.OtpChallengeResponseDto;
import com.trackora.dto.ShopkeeperOtpRequest;
import com.trackora.dto.ShopkeeperOtpVerifyRequest;
import com.trackora.dto.ShopkeeperRegisterRequest;
import com.trackora.dto.UserProfileResponse;
import com.trackora.model.OtpChallenge;
import com.trackora.model.Role;
import com.trackora.model.User;
import com.trackora.repository.OtpChallengeRepository;
import com.trackora.repository.UserRepository;
import com.trackora.security.JwtTokenProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Optional;

/**
 * Service managing user authentication, registration, password hashing, and profile retrieval.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final OtpChallengeRepository otpChallengeRepository;
    private final OtpService otpService;
    private final SecureRandom random = new SecureRandom();

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider tokenProvider,
            OtpChallengeRepository otpChallengeRepository,
            OtpService otpService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.otpChallengeRepository = otpChallengeRepository;
        this.otpService = otpService;
    }

    /**
     * Registers a new Manufacturer account.
     */
    public AuthResponse registerManufacturer(ManufacturerRegisterRequest request) {
        String normalizedEmail = request.email().toLowerCase().trim();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("An account with email '" + normalizedEmail + "' already exists.");
        }

        User user = new User();
        user.setName(request.representativeName().trim());
        user.setEmail(normalizedEmail);
        user.setMobileNumber(request.mobileNumber().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.MANUFACTURER);
        user.setCompanyName(request.companyName().trim());
        user.setGstin(request.gstin());
        user.setMobileVerified(false);

        User savedUser = userRepository.save(user);
        String token = tokenProvider.generateToken(savedUser);

        return new AuthResponse(token, UserProfileResponse.fromUser(savedUser));
    }

    /**
     * Registers a new Shopkeeper account.
     */
    public AuthResponse registerShopkeeper(ShopkeeperRegisterRequest request) {
        String normalizedEmail = request.email().toLowerCase().trim();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("An account with email '" + normalizedEmail + "' already exists.");
        }

        User user = new User();
        user.setName(request.ownerName().trim());
        user.setEmail(normalizedEmail);
        user.setMobileNumber(request.mobileNumber().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.SHOPKEEPER);
        user.setShopName(request.shopName().trim());
        user.setShopAddress(request.shopAddress().trim());
        user.setGstin(request.gstin());
        user.setMobileVerified(false);

        User savedUser = userRepository.save(user);
        String token = tokenProvider.generateToken(savedUser);

        return new AuthResponse(token, UserProfileResponse.fromUser(savedUser));
    }

    /**
     * Authenticates an existing user by email and password.
     */
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().toLowerCase().trim();

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        String token = tokenProvider.generateToken(user);
        return new AuthResponse(token, UserProfileResponse.fromUser(user));
    }

    /**
     * Helper to find a registered shopkeeper by mobile number.
     */
    public User findShopkeeperByMobile(String rawMobile) {
        if (rawMobile == null || rawMobile.isBlank()) return null;
        String digits = rawMobile.replaceAll("\\D", "");
        if (digits.length() > 10 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        if (digits.isBlank()) return null;

        // 1. Direct exact match (handles potential non-unique test accounts safely)
        java.util.List<User> direct = userRepository.findByMobileNumber(rawMobile.trim());
        for (User u : direct) {
            if (isShopkeeper(u)) {
                return u;
            }
        }

        // 2. Normalized match (+91 70225 88342)
        String normalized = OtpService.normalizeMobile(rawMobile);
        java.util.List<User> norm = userRepository.findByMobileNumber(normalized);
        for (User u : norm) {
            if (isShopkeeper(u)) {
                return u;
            }
        }

        // 3. Regex match for the 10 digits directly in MongoDB (targeted, avoids full DB scan)
        java.util.List<User> matches = userRepository.findByMobileNumberRegex(digits);
        for (User u : matches) {
            if (isShopkeeper(u)) {
                return u;
            }
        }

        return null;
    }

    private boolean isShopkeeper(User u) {
        return u != null && u.getRole() == Role.SHOPKEEPER;
    }

    /**
     * Issues an OTP challenge for Shopkeeper Login.
     */
    public OtpChallengeResponseDto requestShopkeeperLoginOtp(ShopkeeperOtpRequest request) {
        String rawMobile = request.mobile() != null ? request.mobile().trim() : "";
        User shopkeeper = findShopkeeperByMobile(rawMobile);

        if (shopkeeper == null) {
            throw new IllegalArgumentException("No Shopkeeper account found with mobile number '" + rawMobile + "'. Please register first.");
        }

        String normalizedMobile = OtpService.normalizeMobile(shopkeeper.getMobileNumber() != null ? shopkeeper.getMobileNumber() : rawMobile);
        String code = String.format("%06d", random.nextInt(1_000_000));
        String challengeId = "SHOP-LOGIN-OTP-" + System.currentTimeMillis() + "-" + (100 + random.nextInt(900));
        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(5 * 60);

        OtpChallenge challenge = new OtpChallenge(
                challengeId,
                normalizedMobile,
                "shopkeeper_login",
                shopkeeper.getId(),
                code,
                true,
                "Shopkeeper login authentication consent",
                expiresAt
        );
        otpChallengeRepository.save(challenge);

        System.out.println("\n================================================================================");
        System.out.printf("[TRACKORA SMS GATEWAY] >>> Shopkeeper Login OTP: [ %s ] (Valid for 5 mins)%n", code);
        System.out.printf("[TRACKORA SMS GATEWAY] >>> Dispatched to Shopkeeper: %s (Shop: %s, Owner: %s)%n",
                normalizedMobile, shopkeeper.getShopName(), shopkeeper.getName());
        System.out.println("================================================================================\n");

        String returnedOtp = otpService.isDemoOtpEnabled() ? code : null;
        return new OtpChallengeResponseDto(
                challengeId,
                OtpService.maskMobile(normalizedMobile),
                expiresAt.toString(),
                returnedOtp
        );
    }

    /**
     * Verifies Shopkeeper Login OTP and returns authenticated JWT session.
     */
    public AuthResponse verifyShopkeeperLoginOtp(ShopkeeperOtpVerifyRequest request) {
        OtpChallenge challenge = otpChallengeRepository.findByChallengeId(request.challengeId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired OTP session. Please request a new OTP."));

        if (!"shopkeeper_login".equals(challenge.getPurpose())) {
            throw new IllegalArgumentException("Invalid OTP challenge purpose.");
        }

        if (Instant.now().isAfter(challenge.getExpiresAt())) {
            throw new IllegalArgumentException("OTP code has expired. Please request a new OTP.");
        }

        if (!challenge.getCode().equals(request.otpCode().trim())) {
            throw new BadCredentialsException("Invalid OTP code. Please enter the 6-digit code received.");
        }

        User shopkeeper = userRepository.findById(challenge.getTargetId())
                .orElseThrow(() -> new IllegalArgumentException("Shopkeeper profile not found."));

        if (shopkeeper.getRole() != Role.SHOPKEEPER) {
            throw new IllegalArgumentException("Account is not authorized as a Shopkeeper.");
        }

        // Mark challenge verified and mobile verified
        challenge.setVerified(true);
        otpChallengeRepository.save(challenge);

        if (!shopkeeper.isMobileVerified()) {
            shopkeeper.setMobileVerified(true);
            userRepository.save(shopkeeper);
        }

        String token = tokenProvider.generateToken(shopkeeper);
        return new AuthResponse(token, UserProfileResponse.fromUser(shopkeeper));
    }

    /**
     * Retrieves the profile of the currently authenticated user.
     */
    public UserProfileResponse getCurrentUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User profile not found for id: " + userId));

        return UserProfileResponse.fromUser(user);
    }
}
