package com.trackora.model;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * MongoDB document representing a registered user in Trackora.
 * Stores common fields alongside role-specific attributes for Manufacturers, Shopkeepers, and Customers.
 */
@Document(collection = "users")
public class User {

    @Id
    private String id;

    // Contact person / representative / owner name
    private String name;

    // Normalized lowercase email. Sparse unique index so customer accounts without email don't clash.
    @Indexed(unique = true, sparse = true)
    private String email;

    @Indexed(sparse = true)
    private String mobileNumber;

    // BCrypt-hashed password (never stored in plaintext)
    private String passwordHash;

    private Role role;

    // Manufacturer specific
    private String companyName;

    // Shopkeeper specific
    private String shopName;
    private String shopAddress;

    // Optional business identifier
    private String gstin;

    // Verification status (only marked true after actual OTP verification)
    private boolean mobileVerified = false;

    // Track read notification IDs for this user
    private java.util.Set<String> readNotificationIds = new java.util.HashSet<>();

    @CreatedDate
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    private Instant updatedAt = Instant.now();

    public User() {
    }

    public User(String id, String name, String email, String mobileNumber, String passwordHash, Role role,
                String companyName, String shopName, String shopAddress, String gstin, boolean mobileVerified) {
        this.id = id;
        this.name = name;
        this.email = email != null ? email.toLowerCase().trim() : null;
        this.mobileNumber = mobileNumber != null ? mobileNumber.trim() : null;
        this.passwordHash = passwordHash;
        this.role = role;
        this.companyName = companyName;
        this.shopName = shopName;
        this.shopAddress = shopAddress;
        this.gstin = gstin != null ? gstin.trim() : null;
        this.mobileVerified = mobileVerified;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email != null ? email.toLowerCase().trim() : null;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber != null ? mobileNumber.trim() : null;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public String getShopName() {
        return shopName;
    }

    public void setShopName(String shopName) {
        this.shopName = shopName;
    }

    public String getShopAddress() {
        return shopAddress;
    }

    public void setShopAddress(String shopAddress) {
        this.shopAddress = shopAddress;
    }

    public String getGstin() {
        return gstin;
    }

    public void setGstin(String gstin) {
        this.gstin = gstin != null ? gstin.trim() : null;
    }

    public boolean isMobileVerified() {
        return mobileVerified;
    }

    public void setMobileVerified(boolean mobileVerified) {
        this.mobileVerified = mobileVerified;
    }

    public java.util.Set<String> getReadNotificationIds() {
        if (readNotificationIds == null) {
            readNotificationIds = new java.util.HashSet<>();
        }
        return readNotificationIds;
    }

    public void setReadNotificationIds(java.util.Set<String> readNotificationIds) {
        this.readNotificationIds = readNotificationIds != null ? readNotificationIds : new java.util.HashSet<>();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
