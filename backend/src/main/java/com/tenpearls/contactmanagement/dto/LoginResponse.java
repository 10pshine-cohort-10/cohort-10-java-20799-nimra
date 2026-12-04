package com.tenpearls.contactmanagement.dto;

public record LoginResponse(
        String message,
        String token,
        String tokenType,
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone
) {
}
