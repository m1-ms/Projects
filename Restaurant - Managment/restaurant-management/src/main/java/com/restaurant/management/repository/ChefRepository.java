package com.restaurant.management.repository;

import com.restaurant.management.entity.Chef;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ChefRepository extends JpaRepository<Chef, Long> {

    Page<Chef> findByNameContainingIgnoreCaseOrSpecializationContainingIgnoreCase(
            String name, String specialization, Pageable pageable);
}