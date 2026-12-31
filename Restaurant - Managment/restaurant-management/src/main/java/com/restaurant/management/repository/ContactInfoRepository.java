package com.restaurant.management.repository;

import com.restaurant.management.entity.ContactInfo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ContactInfoRepository extends JpaRepository<ContactInfo, Long> {

    void deleteByUser_Id(Long userId);

    @EntityGraph(attributePaths = "user")
    @Query("""
            select c from ContactInfo c
            where lower(c.name) like lower(concat('%', :key, '%'))
               or lower(c.email) like lower(concat('%', :key, '%'))
               or lower(c.subject) like lower(concat('%', :key, '%'))
               or lower(c.message) like lower(concat('%', :key, '%'))
               or lower(c.user.username) like lower(concat('%', :key, '%'))
            """)
    Page<ContactInfo> search(@Param("key") String key, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "user")
    Page<ContactInfo> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "user")
    Optional<ContactInfo> findById(Long id);

    @EntityGraph(attributePaths = "user")
    Page<ContactInfo> findByUserId(Long userId, Pageable pageable);
}