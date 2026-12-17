package com.tenpearls.contactmanagement.repository;

import com.tenpearls.contactmanagement.model.Contact;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ContactRepository extends JpaRepository<Contact, Long> {

    Page<Contact> findAllByUserId(Long userId, Pageable pageable);

    Optional<Contact> findByIdAndUserId(Long id, Long userId);

    @Query("""
        SELECT c FROM Contact c
        WHERE c.user.id = :userId
        AND (
            LOWER(c.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
    """)
    Page<Contact> searchContacts(
        @Param("userId") Long userId,
        @Param("keyword") String keyword,
        Pageable pageable
    );
}
