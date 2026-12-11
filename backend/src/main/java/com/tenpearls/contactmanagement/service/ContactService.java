package com.tenpearls.contactmanagement.service;

import com.tenpearls.contactmanagement.model.Contact;
import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.repository.ContactRepository;
import com.tenpearls.contactmanagement.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ContactService {

    private final ContactRepository contactRepository;
    private final UserRepository userRepository;

    public ContactService(
            ContactRepository contactRepository,
            UserRepository userRepository) {
        this.contactRepository = contactRepository;
        this.userRepository = userRepository;
    }

    public Page<Contact> getContacts(
            Long userId, String keyword, int page, int size) {

        Pageable pageable = PageRequest.of(page, size);

        if (keyword != null && !keyword.isBlank()) {
            return contactRepository.searchContacts(
                userId, keyword.trim(), pageable
            );
        }

        return contactRepository.findAllByUserId(userId, pageable);
    }

    public Contact getContact(Long id, Long userId) {
        return contactRepository.findByIdAndUserId(id, userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Contact not found"
            ));
    }

    @Transactional
    public Contact createContact(Contact contact, Long userId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User not found"
            ));

        contact.setId(null);
        contact.setUser(user);

        return contactRepository.save(contact);
    }

    @Transactional
    public Contact updateContact(
            Long id, Contact updatedContact, Long userId) {

        Contact contact = getContact(id, userId);

        contact.setFirstName(updatedContact.getFirstName());
        contact.setLastName(updatedContact.getLastName());
        contact.setTitle(updatedContact.getTitle());
        contact.setEmail(updatedContact.getEmail());
        contact.setPhone(updatedContact.getPhone());

        return contactRepository.save(contact);
    }

    @Transactional
    public void deleteContact(Long id, Long userId) {
        Contact contact = getContact(id, userId);
        contactRepository.delete(contact);
    }
}
