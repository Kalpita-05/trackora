package com.trackora.exception;

import java.time.Instant;

/**
 * Standard error response DTO returned to clients when an exception occurs.
 * Prevents sensitive backend details or raw stack traces from leaking to clients.
 */
public record ErrorResponse(
    int status,
    String error,
    String message,
    Instant timestamp
) {
    public static ErrorResponse of(int status, String error, String message) {
        return new ErrorResponse(status, error, message, Instant.now());
    }
}
