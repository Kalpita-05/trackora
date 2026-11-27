package com.trackora.controller;

import com.trackora.dto.AuthResponse;
import com.trackora.dto.LoginRequest;
import com.trackora.dto.ManufacturerRegisterRequest;
import com.trackora.dto.ShopkeeperRegisterRequest;
import com.trackora.dto.UserProfileResponse;
import com.trackora.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller exposing REST endpoints for user authentication, registration, and profile lookup.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * POST /api/auth/manufacturer/register
     * Public endpoint to register a new Manufacturer.
     */
    @PostMapping("/manufacturer/register")
    public ResponseEntity<AuthResponse> registerManufacturer(@Valid @RequestBody ManufacturerRegisterRequest request) {
        AuthResponse response = authService.registerManufacturer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * POST /api/auth/shopkeeper/register
     * Public endpoint to register a new Shopkeeper.
     */
    @PostMapping("/shopkeeper/register")
    public ResponseEntity<AuthResponse> registerShopkeeper(@Valid @RequestBody ShopkeeperRegisterRequest request) {
        AuthResponse response = authService.registerShopkeeper(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * POST /api/auth/login
     * Public endpoint to authenticate with email and password.
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/auth/me
     * Protected endpoint returning the profile of the user identified by the Bearer JWT token.
     */
    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getCurrentUser(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String userId = (String) authentication.getPrincipal();
        UserProfileResponse profile = authService.getCurrentUserProfile(userId);
        return ResponseEntity.ok(profile);
    }
}
