package com.sripriya.textiles.security;

import java.time.Instant;

import org.springframework.stereotype.Service;

import com.sripriya.textiles.model.RevokedToken;
import com.sripriya.textiles.repository.RevokedTokenRepository;

@Service
public class TokenRevocationService {

    private final RevokedTokenRepository repository;

    public TokenRevocationService(RevokedTokenRepository repository) {
        this.repository = repository;
    }

    public boolean isRevoked(String tokenId) {
        return repository.existsById(tokenId);
    }

    public void revoke(String tokenId, Instant expiration) {
        if (tokenId != null && expiration != null) {
            repository.save(new RevokedToken(tokenId, expiration));
        }
    }
}