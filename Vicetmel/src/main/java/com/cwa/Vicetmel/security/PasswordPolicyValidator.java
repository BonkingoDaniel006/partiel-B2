package com.cwa.Vicetmel.security;

import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class PasswordPolicyValidator {

    private static final int MIN_LENGTH = 12;
    private static final int MAX_LENGTH = 72;

    private static final Set<String> WEAK_PASSWORDS = Set.of(
        "123456789012",
        "password1234",
        "motdepasse12",
        "motdepasse123",
        "azertyuiop12",
        "qwertyuiop12",
        "vicetmel1234",
        "administrateur1"
    );

    public void validate(String rawPassword, String email) {
        if (rawPassword == null || rawPassword.length() < MIN_LENGTH || rawPassword.length() > MAX_LENGTH) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le mot de passe doit contenir entre 12 et 72 caractères."
            );
        }

        boolean hasDigit = rawPassword.chars().anyMatch(Character::isDigit);
        if (!hasDigit) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le mot de passe doit contenir au moins un chiffre."
            );
        }

        String lowerPassword = rawPassword.toLowerCase(Locale.ROOT);
        if (WEAK_PASSWORDS.contains(lowerPassword)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Ce mot de passe est trop courant. Choisissez un mot de passe plus robuste."
            );
        }

        if (email != null && !email.isBlank()) {
            String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
            int atIndex = normalizedEmail.indexOf('@');
            String localPart = atIndex > 0 ? normalizedEmail.substring(0, atIndex) : normalizedEmail;
            if (lowerPassword.contains(normalizedEmail) || (localPart.length() >= 4 && lowerPassword.contains(localPart))) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le mot de passe ne doit pas contenir votre adresse e-mail."
                );
            }
        }
    }
}

