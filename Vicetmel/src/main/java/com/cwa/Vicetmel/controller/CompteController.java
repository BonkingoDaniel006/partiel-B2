package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.dto.AddressResponse;
import com.cwa.Vicetmel.dto.ApiMessageResponse;
import com.cwa.Vicetmel.dto.DeleteAccountRequest;
import com.cwa.Vicetmel.dto.UpdateAddressRequest;
import com.cwa.Vicetmel.dto.UpdateProfileRequest;
import com.cwa.Vicetmel.dto.UserProfileResponse;
import com.cwa.Vicetmel.service.CompteService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/compte")
public class CompteController {

    private final CompteService compteService;

    public CompteController(CompteService compteService) {
        this.compteService = compteService;
    }

    @GetMapping
    public UserProfileResponse getProfile(Authentication authentication) {
        return compteService.getProfile(authentication.getName());
    }

    @PutMapping
    public UserProfileResponse updateProfile(
        @Valid @RequestBody UpdateProfileRequest request,
        Authentication authentication,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        return compteService.updateProfile(authentication.getName(), request, httpRequest, httpResponse);
    }

    @PutMapping("/adresse")
    public AddressResponse updateAddress(
        @Valid @RequestBody UpdateAddressRequest request,
        Authentication authentication
    ) {
        return compteService.updateAddress(authentication.getName(), request);
    }

    @GetMapping("/export")
    public Map<String, Object> exportData(Authentication authentication) {
        return compteService.exportPersonalData(authentication.getName());
    }

    @DeleteMapping
    public ApiMessageResponse deleteAccount(
        @Valid @RequestBody DeleteAccountRequest request,
        Authentication authentication,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        compteService.deleteAccount(authentication.getName(), request, httpRequest, httpResponse, authentication);
        return new ApiMessageResponse("Votre compte a bien été supprimé.");
    }
}

