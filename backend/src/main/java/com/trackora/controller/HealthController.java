package com.trackora.controller;

import com.trackora.dto.HealthResponse;
import org.bson.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * HealthController provides a lightweight status check endpoint.
 * 
 * - Injects MongoTemplate to test actual database connectivity via a MongoDB 'ping' command.
 * - Safely returns whether the database is CONNECTED or DISCONNECTED without exposing credentials.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);
    private final MongoTemplate mongoTemplate;

    public HealthController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * GET /api/health
     * Public endpoint to verify that the backend application is running and check MongoDB connectivity.
     * 
     * @return HTTP 200 OK with HealthResponse JSON payload
     */
    @GetMapping
    public ResponseEntity<HealthResponse> getHealth() {
        String dbStatus;
        String dbName;

        try {
            // Retrieve configured database name and execute 'ping' command using MongoTemplate
            dbName = mongoTemplate.getDb().getName();
            mongoTemplate.getDb().runCommand(new Document("ping", 1));
            dbStatus = "CONNECTED";
        } catch (Exception ex) {
            dbStatus = "DISCONNECTED";
            // Log the general cause without leaking connection credentials
            log.warn("MongoDB ping check failed: {}", ex.getMessage());
            try {
                dbName = mongoTemplate.getDb().getName();
            } catch (Exception e) {
                dbName = "trackora_dev";
            }
        }

        HealthResponse response = new HealthResponse(
            "UP",
            dbStatus,
            dbName,
            "Trackora Backend API",
            "development",
            Instant.now()
        );

        return ResponseEntity.ok(response);
    }
}
