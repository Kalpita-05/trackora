package com.trackora.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.trackora.config.CorsConfig;
import com.trackora.config.SecurityConfig;
import com.trackora.dto.AuthResponse;
import com.trackora.dto.LoginRequest;
import com.trackora.dto.ManufacturerRegisterRequest;
import com.trackora.dto.ShopkeeperRegisterRequest;
import com.trackora.dto.UserProfileResponse;
import com.trackora.model.Role;
import com.trackora.security.JwtAuthenticationFilter;
import com.trackora.security.JwtTokenProvider;
import com.trackora.service.AuthService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AuthService authService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    @DisplayName("POST /api/auth/manufacturer/register should return 201 Created and JWT token")
    void registerManufacturer_shouldReturnCreated() throws Exception {
        ManufacturerRegisterRequest request = new ManufacturerRegisterRequest(
                "Apex Electronics Ltd",
                "Rajesh Kumar",
                "rajesh@apexelectronics.com",
                "+91 98201 11223",
                "secret123",
                "27AAPCA1234F1Z5"
        );

        UserProfileResponse profile = new UserProfileResponse(
                "user-1",
                "Rajesh Kumar",
                "rajesh@apexelectronics.com",
                "+91 98201 11223",
                Role.MANUFACTURER,
                "Apex Electronics Ltd",
                null,
                null,
                "27AAPCA1234F1Z5",
                false,
                Instant.now()
        );
        AuthResponse authResponse = new AuthResponse("mocked-jwt-token-mfg", profile);

        when(authService.registerManufacturer(any(ManufacturerRegisterRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/manufacturer/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("mocked-jwt-token-mfg"))
                .andExpect(jsonPath("$.user.companyName").value("Apex Electronics Ltd"))
                .andExpect(jsonPath("$.user.role").value("MANUFACTURER"));
    }

    @Test
    @DisplayName("POST /api/auth/shopkeeper/register should return 201 Created and JWT token")
    void registerShopkeeper_shouldReturnCreated() throws Exception {
        ShopkeeperRegisterRequest request = new ShopkeeperRegisterRequest(
                "Metro Tech Store",
                "Sunil Mehta",
                "sunil@metrotech.in",
                "+91 98111 22334",
                "Shop 4, Linking Road, Mumbai",
                "secret123",
                null
        );

        UserProfileResponse profile = new UserProfileResponse(
                "user-2",
                "Sunil Mehta",
                "sunil@metrotech.in",
                "+91 98111 22334",
                Role.SHOPKEEPER,
                null,
                "Metro Tech Store",
                "Shop 4, Linking Road, Mumbai",
                null,
                false,
                Instant.now()
        );
        AuthResponse authResponse = new AuthResponse("mocked-jwt-token-shop", profile);

        when(authService.registerShopkeeper(any(ShopkeeperRegisterRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/shopkeeper/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("mocked-jwt-token-shop"))
                .andExpect(jsonPath("$.user.shopName").value("Metro Tech Store"))
                .andExpect(jsonPath("$.user.role").value("SHOPKEEPER"));
    }

    @Test
    @DisplayName("POST /api/auth/login should return 200 OK and token for valid credentials")
    void login_withValidCredentials_shouldReturnOk() throws Exception {
        LoginRequest request = new LoginRequest("rajesh@apexelectronics.com", "secret123");

        UserProfileResponse profile = new UserProfileResponse(
                "user-1",
                "Rajesh Kumar",
                "rajesh@apexelectronics.com",
                "+91 98201 11223",
                Role.MANUFACTURER,
                "Apex Electronics Ltd",
                null,
                null,
                null,
                false,
                Instant.now()
        );
        AuthResponse authResponse = new AuthResponse("mocked-jwt-login", profile);

        when(authService.login(any(LoginRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("mocked-jwt-login"))
                .andExpect(jsonPath("$.user.email").value("rajesh@apexelectronics.com"));
    }

    @Test
    @DisplayName("POST /api/auth/login should return 401 Unauthorized for invalid credentials")
    void login_withInvalidCredentials_shouldReturnUnauthorized() throws Exception {
        LoginRequest request = new LoginRequest("rajesh@apexelectronics.com", "wrongpassword");

        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Invalid email or password."));

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
    }

    @Test
    @DisplayName("GET /api/auth/me without token should return 401 Unauthorized")
    void getMe_withoutToken_shouldReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }
}
