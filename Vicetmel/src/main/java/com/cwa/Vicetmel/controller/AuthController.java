package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.dto.ApiMessageResponse;
import com.cwa.Vicetmel.dto.ChangePasswordRequest;
import com.cwa.Vicetmel.dto.ForgotPasswordRequest;
import com.cwa.Vicetmel.dto.LoginRequest;
import com.cwa.Vicetmel.dto.RegisterRequest;
import com.cwa.Vicetmel.dto.ResetPasswordRequest;
import com.cwa.Vicetmel.dto.UserProfileResponse;
import com.cwa.Vicetmel.security.AuthRateLimiter;
import com.cwa.Vicetmel.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthRateLimiter rateLimiter;

    public AuthController(AuthService authService, AuthRateLimiter rateLimiter) {
        this.authService = authService;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of(
            "token", token.getToken(),
            "headerName", token.getHeaderName()
        );
    }

    @GetMapping("/me")
    public UserProfileResponse me(Authentication authentication) {
        return authService.getCurrentProfile(authentication.getName());
    }

    @PostMapping("/register")
    public ResponseEntity<UserProfileResponse> register(
        @Valid @RequestBody RegisterRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        rateLimiter.checkLimit("register", httpRequest.getRemoteAddr(), 10);
        UserProfileResponse profile = authService.register(request, httpRequest, httpResponse);
        return ResponseEntity.status(HttpStatus.CREATED).body(profile);
    }

    @PostMapping("/login")
    public UserProfileResponse login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        rateLimiter.checkLimit("login", httpRequest.getRemoteAddr(), 15);
        return authService.login(request, httpRequest, httpResponse);
    }

    @PostMapping("/logout")
    public ApiMessageResponse logout(
        HttpServletRequest request,
        HttpServletResponse response,
        Authentication authentication
    ) {
        authService.logout(request, response, authentication);
        return new ApiMessageResponse("Vous avez été déconnecté(e) de votre compte.");
    }

    @PostMapping("/forgot-password")
    public ApiMessageResponse forgotPassword(
        @Valid @RequestBody ForgotPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        rateLimiter.checkLimit("forgot-password", httpRequest.getRemoteAddr(), 10);
        return authService.forgotPassword(request);
    }

    @PostMapping("/reset-password")
    public ApiMessageResponse resetPassword(
        @Valid @RequestBody ResetPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        rateLimiter.checkLimit("reset-password", httpRequest.getRemoteAddr(), 10);
        return authService.resetPassword(request);
    }

    @PostMapping("/change-password")
    public ApiMessageResponse changePassword(
        @Valid @RequestBody ChangePasswordRequest request,
        Authentication authentication
    ) {
        return authService.changePassword(authentication.getName(), request);
    }
}

