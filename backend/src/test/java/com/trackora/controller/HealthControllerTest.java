package com.trackora.controller;

import com.mongodb.client.MongoDatabase;
import com.trackora.config.CorsConfig;
import com.trackora.config.SecurityConfig;
import com.trackora.security.JwtAuthenticationFilter;
import com.trackora.security.JwtTokenProvider;
import org.bson.Document;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(HealthController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class})
class HealthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MongoTemplate mongoTemplate;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    @DisplayName("GET /api/health should return UP status and CONNECTED when Mongo ping succeeds")
    void getHealth_shouldReturnOkAndConnected() throws Exception {
        MongoDatabase mockDb = mock(MongoDatabase.class);
        when(mongoTemplate.getDb()).thenReturn(mockDb);
        when(mockDb.getName()).thenReturn("trackora_db");
        when(mockDb.runCommand(any(Document.class))).thenReturn(new Document("ok", 1.0));

        mockMvc.perform(get("/api/health")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("CONNECTED"))
                .andExpect(jsonPath("$.databaseName").value("trackora_db"))
                .andExpect(jsonPath("$.service").value("Trackora Backend API"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("GET /api/health should return UP status and DISCONNECTED when Mongo ping fails")
    void getHealth_shouldReturnDisconnectedWhenMongoFails() throws Exception {
        MongoDatabase mockDb = mock(MongoDatabase.class);
        when(mongoTemplate.getDb()).thenReturn(mockDb);
        when(mockDb.getName()).thenReturn("trackora_db");
        when(mockDb.runCommand(any(Document.class))).thenThrow(new RuntimeException("Connection refused"));

        mockMvc.perform(get("/api/health")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("DISCONNECTED"))
                .andExpect(jsonPath("$.databaseName").value("trackora_db"));
    }

    @Test
    @DisplayName("GET /api/protected without auth should return 401 Unauthorized")
    void getProtected_shouldRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/protected")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
    }
}
