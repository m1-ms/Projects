package com.restaurant.management.service;

import com.restaurant.management.dto.request.ContactInfoRequest;
import com.restaurant.management.dto.response.ContactInfoResponse;
import com.restaurant.management.dto.response.PageResponse;

public interface ContactInfoService {

    ContactInfoResponse save(ContactInfoRequest request);

    PageResponse<ContactInfoResponse> getAll(int page, int size, String key);

    PageResponse<ContactInfoResponse> getMine(int page, int size);

    ContactInfoResponse getById(Long id);

    ContactInfoResponse update(Long id, ContactInfoRequest request);

    void delete(Long id);
}