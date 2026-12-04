package com.trackora;

import org.bson.Document;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class TrackoraApplicationTests {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Test
    @DisplayName("Verify MongoTemplate connectivity and ping the configured trackora_db database")
    void testMongoConnectivityAndPing() {
        assertThat(mongoTemplate).isNotNull();
        
        // 1. Verify configured database name (trackora_db)
        String dbName = mongoTemplate.getDb().getName();
        System.out.println(">>> [TRACKORA DB CHECK] Configured Database Name: " + dbName);
        assertThat(dbName).isEqualTo("trackora_db");

        // 2. Execute MongoDB ping command via MongoTemplate
        Document pingResult = mongoTemplate.getDb().runCommand(new Document("ping", 1));
        System.out.println(">>> [TRACKORA DB CHECK] Ping Execution Result: " + pingResult.toJson());
        
	assertThat(pingResult.get("ok", Number.class).doubleValue()).isEqualTo(1.0);
    }
}
