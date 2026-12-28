package com.restaurant.management.service;

import com.restaurant.management.dto.response.LegalPageResponse;

public interface LegalService {

    LegalPageResponse getPage(String type);
}