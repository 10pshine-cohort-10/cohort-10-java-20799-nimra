package com.tenpearls.contactmanagement.service;

import com.tenpearls.contactmanagement.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final long expirationMs;

    public JwtService(
            JwtEncoder jwtEncoder,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.jwtEncoder = jwtEncoder;
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {

        Instant issuedAt = Instant.now();

        Instant expiresAt = issuedAt.plus(
                expirationMs,
                ChronoUnit.MILLIS
        );

        JwtClaimsSet.Builder claimsBuilder = JwtClaimsSet.builder()
                .issuer("contact-management-system")
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .subject(user.getId().toString());

        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            claimsBuilder.claim("email", user.getEmail());
        }

        if (user.getFirstName() != null) {
            claimsBuilder.claim("firstName", user.getFirstName());
        }

        JwtClaimsSet claims = claimsBuilder.build();

        return jwtEncoder.encode(
                JwtEncoderParameters.from(
                        JwsHeader.with(MacAlgorithm.HS256).build(),
                        claims
                )
        ).getTokenValue();
    }
}