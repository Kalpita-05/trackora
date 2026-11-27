package com.trackora.dto;

/**
 * Authentication response payload containing the JWT token and the authenticated user's profile.
 */
public record AuthResponse(
    String token,
    UserProfileResponse user
) {}
