package com.cwa.Vicetmel.security;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class AuthRateLimiter {

    private static final Duration WINDOW = Duration.ofMinutes(1);
    private static final int MAX_ENTRIES = 10_000;

    private final Map<String, Deque<Instant>> buckets = new ConcurrentHashMap<>();

    public void checkLimit(String bucketName, String clientKey, int maxRequests) {
        Instant now = Instant.now();
        Instant cutoff = now.minus(WINDOW);

        if (buckets.size() > MAX_ENTRIES) {
            buckets.entrySet().removeIf(entry -> {
                synchronized (entry.getValue()) {
                    while (!entry.getValue().isEmpty() && entry.getValue().peekFirst().isBefore(cutoff)) {
                        entry.getValue().pollFirst();
                    }
                    return entry.getValue().isEmpty();
                }
            });
        }

        String key = bucketName + ":" + (clientKey == null ? "unknown" : clientKey);
        Deque<Instant> timestamps = buckets.computeIfAbsent(key, ignored -> new ArrayDeque<>());

        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Trop de tentatives. Veuillez patienter une minute avant de réessayer."
                );
            }
            timestamps.addLast(now);
        }
    }

    public void clearAll() {
        buckets.clear();
    }
}

