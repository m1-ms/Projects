package com.restaurant.management.service.impl;

import com.restaurant.management.config.CacheNames;
import com.restaurant.management.dto.request.AdminUserRequest;
import com.restaurant.management.dto.request.AdminUserUpdateRequest;
import com.restaurant.management.dto.request.AuditSearchCriteria;
import com.restaurant.management.dto.request.UserProfileUpdateRequest;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.dto.response.UserResponse;
import com.restaurant.management.entity.RestaurantRole;
import com.restaurant.management.entity.RestaurantUser;
import com.restaurant.management.entity.RestaurantUserDetails;
import com.restaurant.management.enums.RoleCode;
import com.restaurant.management.exception.DuplicateResourceException;
import com.restaurant.management.exception.EmptyResultException;
import com.restaurant.management.exception.InvalidRequestException;
import com.restaurant.management.exception.ResourceInUseException;
import com.restaurant.management.exception.ResourceNotFoundException;
import com.restaurant.management.mapper.RestaurantUserMapper;
import com.restaurant.management.repository.ContactInfoRepository;
import com.restaurant.management.repository.RestaurantCartRepository;
import com.restaurant.management.repository.RestaurantFavoriteRepository;
import com.restaurant.management.repository.RestaurantOrderRepository;
import com.restaurant.management.repository.RestaurantRoleRepository;
import com.restaurant.management.repository.RestaurantUserRepository;
import com.restaurant.management.repository.ReviewRepository;
import com.restaurant.management.repository.specification.AuditSpecifications;
import com.restaurant.management.repository.specification.UserSpecifications;
import com.restaurant.management.security.CurrentUserService;
import com.restaurant.management.service.UserService;
import com.restaurant.management.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final RestaurantUserRepository userRepository;
    private final RestaurantUserMapper userMapper;
    private final CurrentUserService currentUserService;
    private final RestaurantRoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final RestaurantOrderRepository orderRepository;
    private final RestaurantCartRepository cartRepository;
    private final RestaurantFavoriteRepository favoriteRepository;
    private final ContactInfoRepository contactInfoRepository;
    private final ReviewRepository reviewRepository;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(
            String key, RoleCode role, AuditSearchCriteria criteria, int page, int size) {
        Pageable pageable = PaginationUtil.toPageable(page, size, Sort.by(Sort.Direction.ASC, "id"));
        criteria.validate();
        String normalizedKey = (key == null || key.isBlank()) ? null : key.trim();

        Specification<RestaurantUser> specification = AuditSpecifications.<RestaurantUser>matching(criteria)
                .and(UserSpecifications.matching(normalizedKey, role));

        Page<UserResponse> result = userRepository.findAll(specification, pageable)
                .map(userMapper::toResponse);

        if (result.getTotalElements() == 0) {
            throw new EmptyResultException("user.search.empty");
        }
        return PageResponse.from(result);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUser(Long id) {
        return userMapper.toResponse(findOrThrow(id));
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheNames.DASHBOARD, allEntries = true)
    public UserResponse createUser(AdminUserRequest request) {
        String username = request.getUsername().trim();
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateResourceException("auth.username.duplicate", username);
        }

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByDetailsEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("auth.email.duplicate", email);
        }

        RestaurantUser user = userMapper.toEntity(
                request, passwordEncoder.encode(request.getPassword()), findRole(RoleCode.USER));
        if (request.getRole() == RoleCode.ADMIN) {
            user.getRoles().add(findRole(RoleCode.ADMIN));
        }

        return userMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponse updateUser(Long id, AdminUserUpdateRequest request) {
        RestaurantUser user = findOrThrow(id);

        if (isCurrentUser(id) && request.getRole() != RoleCode.ADMIN) {
            throw new InvalidRequestException("user.self.role");
        }

        applyDetails(user, request);

        user.getRoles().clear();
        user.getRoles().add(findRole(RoleCode.USER));
        if (request.getRole() == RoleCode.ADMIN) {
            user.getRoles().add(findRole(RoleCode.ADMIN));
        }

        return userMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheNames.DASHBOARD, allEntries = true)
    public void deleteUser(Long id) {
        RestaurantUser user = findOrThrow(id);

        if (isCurrentUser(id)) {
            throw new InvalidRequestException("user.self.delete");
        }
        if (orderRepository.existsByUserId(id)) {
            throw new ResourceInUseException("user.has.orders", user.getUsername());
        }

        cartRepository.findByUser_Id(id).ifPresent(cartRepository::delete);
        favoriteRepository.deleteAllByUser_Id(id);
        contactInfoRepository.deleteByUser_Id(id);
        reviewRepository.deleteByUser_Id(id);
        userRepository.delete(user);
    }

    @Override
    @Transactional
    public UserResponse updateCurrentUser(UserProfileUpdateRequest request) {
        RestaurantUser user = currentUserService.getCurrentUser();
        applyDetails(user, request);
        return userMapper.toResponse(userRepository.save(user));
    }

    private void applyDetails(RestaurantUser user, UserProfileUpdateRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByDetailsEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw new DuplicateResourceException("auth.email.duplicate", email);
        }

        RestaurantUserDetails details = user.getDetails();
        details.setEmail(email);
        details.setAge(request.getAge());
        details.setPhoneNumber(normalize(request.getPhoneNumber()));
        details.setAddress(normalize(request.getAddress()));
    }

    private boolean isCurrentUser(Long id) {
        return currentUserService.getCurrentUser().getId().equals(id);
    }

    private RestaurantUser findOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("user.notfound", String.valueOf(id)));
    }

    private RestaurantRole findRole(RoleCode code) {
        return roleRepository.findByCode(code)
                .orElseThrow(() -> new IllegalStateException("Role " + code + " is missing"));
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}