package com.tenpearls.contactmanagement.controller;

import com.tenpearls.contactmanagement.model.Contact;
import com.tenpearls.contactmanagement.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/contacts")
@CrossOrigin(origins = "http://localhost:5173")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping
    public Page<Contact> getAllContacts(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return contactService.getContacts(
            getUserId(jwt), keyword, page, size
        );
    }

    @GetMapping("/{id}")
    public Contact getContact(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {

        return contactService.getContact(id, getUserId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Contact createContact(
            @Valid @RequestBody Contact contact,
            @AuthenticationPrincipal Jwt jwt) {

        return contactService.createContact(contact, getUserId(jwt));
    }

    @PutMapping("/{id}")
    public Contact updateContact(
            @PathVariable Long id,
            @Valid @RequestBody Contact contact,
            @AuthenticationPrincipal Jwt jwt) {

        return contactService.updateContact(
            id, contact, getUserId(jwt)
        );
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteContact(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {

        contactService.deleteContact(id, getUserId(jwt));
    }

    private Long getUserId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}