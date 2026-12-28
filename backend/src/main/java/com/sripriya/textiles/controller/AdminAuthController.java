
package com.sripriya.textiles.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sripriya.textiles.dto.AdminLoginRequest;
import com.sripriya.textiles.dto.AdminLoginResponse;
import com.sripriya.textiles.security.JwtService;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000"
})
public class AdminAuthController {

    @Value("${app.admin.username}")
    private String adminUsername;

    @Value("${app.admin.password-hash}")
    private String adminPasswordHash;

    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AdminAuthController(
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody AdminLoginRequest request) {

        if (request.getUsername() == null
                || request.getPassword() == null
                || !adminUsername.equals(request.getUsername())
                || !passwordEncoder.matches(
                    request.getPassword(), adminPasswordHash)) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "Invalid username or password"));
        }

        String token = jwtService.generateToken(adminUsername);

        return ResponseEntity.ok(
            new AdminLoginResponse(token, adminUsername, "ADMIN")
        );
    }
}
