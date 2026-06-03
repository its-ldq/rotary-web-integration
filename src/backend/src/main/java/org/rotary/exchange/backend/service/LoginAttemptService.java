package org.rotary.exchange.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service to track failed login attempts for brute force protection.
 * GDPR compliant: stores only email hash, not actual email.
 */
@Service
@Slf4j
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 10;
    private static final long BLOCK_DURATION_MINUTES = 15;

    // Key: email hash, Value: attempt info
    private final Map<Integer, AttemptInfo> attempts = new ConcurrentHashMap<>();

    /**
     * Record a failed login attempt
     */
    public void loginFailed(String email) {
        int key = email.toLowerCase().hashCode();
        attempts.compute(key, (k, info) -> {
            if (info == null || info.isExpired()) {
                return new AttemptInfo(1, Instant.now());
            }
            return new AttemptInfo(info.count + 1, info.firstAttempt);
        });
        
        AttemptInfo info = attempts.get(key);
        if (info != null && info.count >= MAX_ATTEMPTS) {
            log.warn("Account locked due to {} failed login attempts", info.count);
        }
    }

    /**
     * Record a successful login - clears the attempt counter
     */
    public void loginSucceeded(String email) {
        int key = email.toLowerCase().hashCode();
        attempts.remove(key);
    }

    /**
     * Check if the account is currently blocked
     */
    public boolean isBlocked(String email) {
        int key = email.toLowerCase().hashCode();
        AttemptInfo info = attempts.get(key);
        
        if (info == null) {
            return false;
        }
        
        if (info.isExpired()) {
            attempts.remove(key);
            return false;
        }
        
        return info.count >= MAX_ATTEMPTS;
    }

    /**
     * Get remaining lockout time in minutes
     */
    public long getRemainingLockoutMinutes(String email) {
        int key = email.toLowerCase().hashCode();
        AttemptInfo info = attempts.get(key);
        
        if (info == null || info.isExpired()) {
            return 0;
        }
        
        long elapsedMinutes = (Instant.now().getEpochSecond() - info.firstAttempt.getEpochSecond()) / 60;
        return Math.max(0, BLOCK_DURATION_MINUTES - elapsedMinutes);
    }

    private static class AttemptInfo {
        final int count;
        final Instant firstAttempt;

        AttemptInfo(int count, Instant firstAttempt) {
            this.count = count;
            this.firstAttempt = firstAttempt;
        }

        boolean isExpired() {
            return Instant.now().isAfter(
                    firstAttempt.plusSeconds(BLOCK_DURATION_MINUTES * 60)
            );
        }
    }
}
