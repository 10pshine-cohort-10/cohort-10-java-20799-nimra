package com.tenpearls.contactmanagement.service;

import com.tenpearls.contactmanagement.dto.LoginRequest;
import com.tenpearls.contactmanagement.dto.RegisterRequest;
import com.tenpearls.contactmanagement.exception.AuthenticationFailedException;
import com.tenpearls.contactmanagement.exception.DuplicateAccountException;
import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.repository.UserRepository;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email/phone or password.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User register(RegisterRequest request) {

        String rawEmail = normalize(request.getEmail());
        String email = rawEmail == null ? null : rawEmail.toLowerCase(Locale.ROOT);
        String phone = normalize(request.getPhone());

        if (email == null && phone == null) {
            throw new IllegalArgumentException(
                    "Please provide either an email address or phone number."
            );
        }

        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateAccountException(
                    "An account with this email already exists."
            );
        }

        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new DuplicateAccountException(
                    "An account with this phone number already exists."
            );
        }

        User user = new User();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        try {
            return userRepository.save(user);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateAccountException(
                    "An account with this email or phone already exists."
            );
        }
    }

    @Transactional(readOnly = true)
    public User login(LoginRequest request) {

        String identifier = normalize(request.getIdentifier());

        User user = identifier == null
                ? null
                : userRepository.findByEmailIgnoreCase(identifier)
                        .or(() -> userRepository.findByPhone(identifier))
                        .orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new AuthenticationFailedException(INVALID_CREDENTIALS_MESSAGE);
        }

        return user;
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}