
package com.sripriya.textiles.controller;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sripriya.textiles.dto.AdminLoginRequest;
import com.sripriya.textiles.dto.AdminLoginResponse;
import com.sripriya.textiles.model.AdminLoginAttempt;
import com.sripriya.textiles.repository.AdminLoginAttemptRepository;
import com.sripriya.textiles.security.JwtService;

@RestController
@RequestMapping("/api/admin")
public class AdminAuthController {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCK_DURATION_MINUTES = 15;
    private static final String ADMIN_LOCK_ID = "admin";

    @Value("${app.admin.username}")
    private String adminUsername;

    @Value("${app.admin.password-hash}")
    private String adminPasswordHash;

    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AdminLoginAttemptRepository attemptRepository;

    public AdminAuthController(
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AdminLoginAttemptRepository attemptRepository) {

        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.attemptRepository = attemptRepository;
    }

    @PostMapping("/login")
    public synchronized ResponseEntity<?> login(
            @RequestBody(required = false) AdminLoginRequest request) {

        Instant now = Instant.now();

        AdminLoginAttempt attempt = attemptRepository
                .findById(ADMIN_LOCK_ID)
                .orElseGet(() -> new AdminLoginAttempt(ADMIN_LOCK_ID));

        // Check account lock.
        if (attempt.getLockedUntil() != null) {

            if (now.isBefore(attempt.getLockedUntil())) {

                long seconds = Math.max(
                        1,
                        Duration.between(
                                now,
                                attempt.getLockedUntil()
                        ).toSeconds()
                );

                long minutesRemaining = (seconds + 59) / 60;

                return ResponseEntity.status(HttpStatus.LOCKED)
                        .body(Map.of(
                                "message",
                                "Too many failed attempts. Try again in "
                                        + minutesRemaining + " minutes."
                        ));
            }

            // Lock expired.
            attempt.setFailedAttempts(0);
            attempt.setLockedUntil(null);
        }

        // Validate credentials.
        boolean validCredentials =
                request != null
                && request.getUsername() != null
                && request.getPassword() != null
                && adminUsername.equals(request.getUsername())
                && passwordEncoder.matches(
                        request.getPassword(),
                        adminPasswordHash
                );

        if (!validCredentials) {

            int failedAttempts = attempt.getFailedAttempts() + 1;

            attempt.setFailedAttempts(failedAttempts);

            if (failedAttempts >= MAX_FAILED_ATTEMPTS) {

                attempt.setLockedUntil(
                        now.plus(Duration.ofMinutes(
                                LOCK_DURATION_MINUTES
                        ))
                );

                attemptRepository.save(attempt);

                return ResponseEntity.status(HttpStatus.LOCKED)
                        .body(Map.of(
                                "message",
                                "Too many failed login attempts. "
                                        + "Admin login is locked for "
                                        + LOCK_DURATION_MINUTES
                                        + " minutes."
                        ));
            }

            attemptRepository.save(attempt);

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Invalid username or password. "
                                    + (MAX_FAILED_ATTEMPTS - failedAttempts)
                                    + " attempts remaining."
                    ));
        }

        // Successful login clears stored failed attempts.
        attemptRepository.deleteById(ADMIN_LOCK_ID);

        String token = jwtService.generateToken(adminUsername);

        return ResponseEntity.ok(
                new AdminLoginResponse(
                        token,
                        adminUsername,
                        "ADMIN"
                )
        );
    }
}
