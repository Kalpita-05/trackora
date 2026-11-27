package com.trackora.dto;

import com.trackora.model.Role;
import com.trackora.model.User;

import java.time.Instant;

/**
 * Safe public user profile response.
 * NEVER includes password hashes or internal security secrets.
 */
public record UserProfileResponse(
    String id,
    String name,
    String email,
    String mobileNumber,
    Role role,
    String companyName,
    String shopName,
    String shopAddress,
    String gstin,
    boolean mobileVerified,
    Instant createdAt
) {
    public static UserProfileResponse fromUser(User user) {
        return new UserProfileResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getMobileNumber(),
            user.getRole(),
            user.getCompanyName(),
            user.getShopName(),
            user.getShopAddress(),
            user.getGstin(),
            user.isMobileVerified(),
            user.getCreatedAt()
        );
    }
}
