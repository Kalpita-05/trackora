package com.trackora.util;

import java.security.SecureRandom;

/**
 * Utility for generating cryptographically random, URL-safe identifiers (Requirement 2).
 * Guarantees at least 10 characters, URL safety without padding, and high entropy.
 */
public final class IdGenerator {

    private static final String ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    private static final SecureRandom RANDOM = new SecureRandom();
    public static final int DEFAULT_LENGTH = 14;

    private IdGenerator() {
    }

    /**
     * Generates a cryptographically random URL-safe ID of standard length (14 characters).
     */
    public static String generateId() {
        return generateId(DEFAULT_LENGTH);
    }

    /**
     * Generates a cryptographically random URL-safe ID of specified length (minimum 10).
     */
    public static String generateId(int length) {
        int safeLength = Math.max(10, length);
        StringBuilder sb = new StringBuilder(safeLength);
        for (int i = 0; i < safeLength; i++) {
            int index = RANDOM.nextInt(ALPHABET.length());
            sb.append(ALPHABET.charAt(index));
        }
        return sb.toString();
    }
}
