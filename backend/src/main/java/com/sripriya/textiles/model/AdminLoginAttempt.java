
package com.sripriya.textiles.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "admin_login_attempts")
public class AdminLoginAttempt {

    @Id
    private String id;

    private int failedAttempts;

    private Instant lockedUntil;

    public AdminLoginAttempt() {
    }

    public AdminLoginAttempt(String id) {
        this.id = id;
        this.failedAttempts = 0;
        this.lockedUntil = null;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public int getFailedAttempts() {
        return failedAttempts;
    }

    public void setFailedAttempts(int failedAttempts) {
        this.failedAttempts = failedAttempts;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }

    public void setLockedUntil(Instant lockedUntil) {
        this.lockedUntil = lockedUntil;
    }
}
