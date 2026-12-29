package com.restaurant.management.service.impl;

import com.restaurant.management.config.CacheNames;
import com.restaurant.management.dto.request.ChefRequest;
import com.restaurant.management.dto.request.ChefUpdateRequest;
import com.restaurant.management.dto.response.ChefResponse;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.entity.Chef;
import com.restaurant.management.exception.ResourceNotFoundException;
import com.restaurant.management.mapper.ChefMapper;
import com.restaurant.management.repository.ChefRepository;
import com.restaurant.management.service.ChefService;
import com.restaurant.management.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChefServiceImpl implements ChefService {

    private final ChefRepository chefRepository;
    private final ChefMapper chefMapper;

    @Override
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.CHEFS, key = "'all:' + #page + ':' + #size",
            condition = "#key == null || #key.isBlank()")
    public PageResponse<ChefResponse> getAll(int page, int size, String key) {
        Pageable pageable = PaginationUtil.toPageable(page, size, Sort.by(Sort.Direction.ASC, "id"));
        Page<ChefResponse> result = (key == null || key.isBlank()
                ? chefRepository.findAll(pageable)
                : chefRepository.findByNameContainingIgnoreCaseOrSpecializationContainingIgnoreCase(
                        key.trim(), key.trim(), pageable))
                .map(chefMapper::toResponse);
        return PageResponse.from(result);
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.CHEFS, key = "'id:' + #id")
    public ChefResponse getById(Long id) {
        return chefMapper.toResponse(findOrThrow(id));
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = {CacheNames.CHEFS, CacheNames.DASHBOARD}, allEntries = true)
    public ChefResponse save(ChefRequest request) {
        return chefMapper.toResponse(chefRepository.save(chefMapper.toEntity(request)));
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = {CacheNames.CHEFS, CacheNames.DASHBOARD}, allEntries = true)
    public ChefResponse update(ChefUpdateRequest request) {
        Chef chef = findOrThrow(request.getId());
        chefMapper.updateEntity(chef, request);
        return chefMapper.toResponse(chefRepository.save(chef));
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = {CacheNames.CHEFS, CacheNames.DASHBOARD}, allEntries = true)
    public void delete(Long id) {
        chefRepository.delete(findOrThrow(id));
    }

    private Chef findOrThrow(Long id) {
        return chefRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("chef.notfound", String.valueOf(id)));
    }
}