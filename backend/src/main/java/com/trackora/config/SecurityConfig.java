package com.trackora.config;

import com.trackora.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

/**
 * Security Configuration for Trackora Backend.
 * 
 * Configures:
 * 1. BCrypt password hashing encoder bean.
 * 2. Publicly accessible authentication endpoints (/api/auth/login, /api/auth/*\/register, /api/health).
 * 3. Protected endpoints requiring a valid JWT Bearer token.
 * 4. Stateless session management and CSRF disabled for RESTful APIs.
 * 5. JwtAuthenticationFilter before UsernamePasswordAuthenticationFilter.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final CorsConfigurationSource corsConfigurationSource;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(CorsConfigurationSource corsConfigurationSource, JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.corsConfigurationSource = corsConfigurationSource;
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // Enable CORS using our custom CorsConfigurationSource
            .cors(cors -> cors.configurationSource(corsConfigurationSource))
            
            // Disable CSRF since REST APIs use stateless JWT authentication
            .csrf(AbstractHttpConfigurer::disable)
            
            // Configure stateless session policy (no HTTP session cookies)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            
            // Handle unauthorized access with HTTP 401
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint((request, response, authException) ->
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized: " + authException.getMessage())
                )
            )
            
            // Authorization rules
            .authorizeHttpRequests(auth -> auth
                // Allow CORS preflight requests
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // Public health check
                .requestMatchers("/api/health", "/api/health/**").permitAll()
                // Public QR scan endpoints (Requirement 4: no login required)
                .requestMatchers("/api/public/scan/**", "/q/**", "/b/**", "/v/**").permitAll()
                // Public authentication endpoints (login, registration, shopkeeper OTP)
                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/manufacturer/register",
                    "/api/auth/shopkeeper/register",
                    "/api/auth/shopkeeper/otp/**",
                    "/api/auth/customer/otp/request",
                    "/api/auth/customer/otp/verify"
                ).permitAll()
                // The staff QR lookup can return full electronic sale details.
                .requestMatchers(HttpMethod.POST, "/api/qr/lookup").hasAnyRole("MANUFACTURER", "SHOPKEEPER")
                // All other endpoints require authentication
                .anyRequest().authenticated()
            )
            
            // Add JWT filter before UsernamePasswordAuthenticationFilter
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
