
package com.sripriya.textiles.controller;

import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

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

    private static final int MAX_LOGIN_REQUESTS = 10;
    private static final Duration RATE_LIMIT_WINDOW = Duration.ofMinutes(1);
    private static final int MAX_TRACKED_IPS = 5000;

    private final Map<String, LoginRateLimit> rateLimitBuckets =
            new LinkedHashMap<>(16, 0.75f, true);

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
            @RequestBody(required = false) AdminLoginRequest request,
            HttpServletRequest httpRequest) {

        Instant now = Instant.now();

        // Apply per-client-IP request rate limit.
        String clientIp = getClientIp(httpRequest);

        if (isRateLimited(clientIp, now)) {

            LoginRateLimit bucket = rateLimitBuckets.get(clientIp);

            long retryAfter = Math.max(
                    1,
                    Duration.between(
                            now,
                            bucket.windowStartedAt.plus(RATE_LIMIT_WINDOW)
                    ).toSeconds() + 1
            );

            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", String.valueOf(retryAfter))
                    .body(Map.of(
                            "message",
                            "Too many login requests. Please try again later."
                    ));
        }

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

    private String getClientIp(HttpServletRequest request) {

        String forwardedFor = request.getHeader("X-Forwarded-For");

        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }

        return request.getRemoteAddr();
    }

    private boolean isRateLimited(String clientIp, Instant now) {

        // Remove expired entries to keep memory usage under control.
        rateLimitBuckets.entrySet().removeIf(entry ->
                entry.getValue().windowStartedAt
                        .plus(RATE_LIMIT_WINDOW.multipliedBy(2))
                        .isBefore(now)
        );

        LoginRateLimit bucket = rateLimitBuckets.get(clientIp);

        if (bucket == null) {
            bucket = new LoginRateLimit(now);
            rateLimitBuckets.put(clientIp, bucket);
        }

        // Start a new one-minute window when the old one expires.
        if (!now.isBefore(bucket.windowStartedAt.plus(RATE_LIMIT_WINDOW))) {
            bucket.windowStartedAt = now;
            bucket.requestCount = 0;
        }

        if (bucket.requestCount >= MAX_LOGIN_REQUESTS) {
            return true;
        }

        bucket.requestCount++;

        // Keep the number of tracked IP addresses bounded.
        while (rateLimitBuckets.size() > MAX_TRACKED_IPS) {
            Iterator<String> iterator =
                    rateLimitBuckets.keySet().iterator();

            if (iterator.hasNext()) {
                iterator.next();
                iterator.remove();
            }
        }

        return false;
    }

    private static class LoginRateLimit {

        private Instant windowStartedAt;
        private int requestCount;

        private LoginRateLimit(Instant windowStartedAt) {
            this.windowStartedAt = windowStartedAt;
            this.requestCount = 0;
        }
    }
}
