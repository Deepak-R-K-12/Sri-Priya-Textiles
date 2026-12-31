package com.sripriya.textiles.controller;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sripriya.textiles.security.JwtService;
import com.sripriya.textiles.security.TokenRevocationService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/admin")
public class AdminLogoutController {

    private final JwtService jwtService;
    private final TokenRevocationService revocationService;

    public AdminLogoutController(
            JwtService jwtService,
            TokenRevocationService revocationService) {
        this.jwtService = jwtService;
        this.revocationService = revocationService;
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {

        String header = request.getHeader("Authorization");

        if (header == null || !header.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication token is missing"));
        }

        try {
            String token = header.substring(7);

            String tokenId = jwtService.extractTokenId(token);
            Instant expiration = jwtService.extractExpiration(token).toInstant();

            revocationService.revoke(tokenId, expiration);

            return ResponseEntity.ok(
                    Map.of("message", "Logged out successfully"));

        } catch (Exception exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid or expired token"));
        }
    }
}