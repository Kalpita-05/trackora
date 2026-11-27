package com.trackora.dto;

import java.time.Instant;

/**
 * Data Transfer Object (DTO) representing the response for the /api/health endpoint.
 * Contains only safe public status and database connectivity information without exposing credentials or internal connection strings.
 * 
 * Uses Java 17 record syntax for an immutable, concise data carrier.
 */
public record HealthResponse(
    String status,
    String database,
    String databaseName,
    String service,
    String environment,
    Instant timestamp
) {}
