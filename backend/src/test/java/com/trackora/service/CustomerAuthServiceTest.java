package com.trackora.service;

import com.trackora.model.ElectronicUnit;
import com.trackora.model.OtpChallenge;
import com.trackora.model.Role;
import com.trackora.model.User;
import com.trackora.repository.ElectronicUnitRepository;
import com.trackora.repository.OtpChallengeRepository;
import com.trackora.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class CustomerAuthServiceTest {
    private static final String MOBILE = "+91 90000 00001";

    private final ElectronicUnitRepository sales = mock(ElectronicUnitRepository.class);
    private final OtpChallengeRepository challenges = mock(OtpChallengeRepository.class);
    private final MongoTemplate mongo = mock(MongoTemplate.class);
    private final JwtTokenProvider tokens = mock(JwtTokenProvider.class);
    private final OtpService otpService = mock(OtpService.class);
    private final MockEnvironment environment = new MockEnvironment();
    private final CustomerAuthService service = new CustomerAuthService(
            sales, challenges, mongo, tokens, otpService, environment);

    @Test
    void normalizesSaleMobileAndSignsInOnlyAfterConsumingLoginChallenge() {
        environment.setActiveProfiles("development");
        when(otpService.isDemoOtpEnabled()).thenReturn(true);
        ElectronicUnit sale = new ElectronicUnit();
        sale.setId("test-sale");
        sale.setStatus("registered");
        sale.setCustomerMobile(MOBILE);
        when(sales.findByCustomerMobileOrderByCreatedAtDesc(MOBILE)).thenReturn(List.of(sale));

        var response = service.requestOtp("90000-00001");
        var stored = ArgumentCaptor.forClass(OtpChallenge.class);
        verify(challenges).save(stored.capture());
        assertThat(stored.getValue().getMobile()).isEqualTo(MOBILE);
        assertThat(stored.getValue().isConsentAccepted()).isFalse();
        verifyNoInteractions(tokens, mongo);

        // A wrong code or an ineligible challenge produces no MongoDB match.
        assertThatThrownBy(() -> service.verifyOtp(response.challengeId(), "123456"))
                .isInstanceOf(BadCredentialsException.class);
        verifyNoInteractions(tokens);

        User user = new User();
        user.setRole(Role.CUSTOMER);
        user.setMobileNumber(MOBILE);
        when(sales.findById(sale.getId())).thenReturn(Optional.of(sale));
        when(mongo.findAndModify(any(), any(), eq(OtpChallenge.class))).thenReturn(stored.getValue()).thenReturn(null);
        when(mongo.findAndModify(any(), any(), any(), eq(User.class))).thenReturn(user);
        when(tokens.generateToken(user)).thenReturn("test-token");

        assertThat(service.verifyOtp(response.challengeId(), response.demoOtp()).user().role())
                .isEqualTo(Role.CUSTOMER);
        assertThatThrownBy(() -> service.verifyOtp(response.challengeId(), response.demoOtp()))
                .isInstanceOf(BadCredentialsException.class);
        verify(tokens).generateToken(user);

        var query = ArgumentCaptor.forClass(Query.class);
        verify(mongo, times(3)).findAndModify(query.capture(), any(), eq(OtpChallenge.class));
        assertThat(query.getValue().getQueryObject())
                .containsEntry("purpose", "customer_login")
                .containsEntry("consentAccepted", false)
                .containsEntry("verified", false)
                .containsEntry("code", response.demoOtp())
                .containsKey("expiresAt");
    }

    @Test
    void demoFlagAloneDoesNotEnableCustomerLogin() {
        when(otpService.isDemoOtpEnabled()).thenReturn(true);
        assertThatThrownBy(() -> service.requestOtp(MOBILE)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.verifyOtp("challenge", "123456"))
                .isInstanceOf(ResponseStatusException.class);
        verifyNoInteractions(sales, challenges, mongo, tokens);
    }
}
