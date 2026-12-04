package com.trackora.controller;

import com.trackora.dto.AuthResponse;
import com.trackora.dto.OtpChallengeResponseDto;
import com.trackora.exception.ErrorResponse;
import com.trackora.service.CustomerAuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth/customer/otp")
public class CustomerAuthController {

    private final CustomerAuthService customerAuthService;

    public CustomerAuthController(CustomerAuthService customerAuthService) {
        this.customerAuthService = customerAuthService;
    }

    @PostMapping("/request")
    public OtpChallengeResponseDto request(@Valid @RequestBody MobileRequest request) {
        return customerAuthService.requestOtp(request.mobile());
    }

    @PostMapping("/verify")
    public AuthResponse verify(@Valid @RequestBody VerificationRequest request) {
        return customerAuthService.verifyOtp(request.challengeId(), request.otpCode());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> verificationUnavailable(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(ErrorResponse.of(exception.getStatusCode().value(), "Service Unavailable", exception.getReason()));
    }

    public record MobileRequest(@NotBlank String mobile) {}

    public record VerificationRequest(@NotBlank String challengeId, @Pattern(regexp = "[0-9]{6}") @NotBlank String otpCode) {}
}
