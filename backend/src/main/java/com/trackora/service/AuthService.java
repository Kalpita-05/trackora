package com.trackora.service;

import com.trackora.dto.AuthResponse;
import com.trackora.dto.LoginRequest;
import com.trackora.dto.ManufacturerRegisterRequest;
import com.trackora.dto.ShopkeeperRegisterRequest;
import com.trackora.dto.UserProfileResponse;
import com.trackora.model.Role;
import com.trackora.model.User;
import com.trackora.repository.UserRepository;
import com.trackora.security.JwtTokenProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Service managing user authentication, registration, password hashing, and profile retrieval.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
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
     * Retrieves the profile of the currently authenticated user.
     */
    public UserProfileResponse getCurrentUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User profile not found for id: " + userId));

        return UserProfileResponse.fromUser(user);
    }
}
