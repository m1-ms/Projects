package com.restaurant.management.controller;

import com.restaurant.management.dto.response.ApiResponse;
import com.restaurant.management.dto.response.LegalPageResponse;
import com.restaurant.management.service.LegalService;
import com.restaurant.management.util.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/legal")
@RequiredArgsConstructor
public class LegalController {

    private final LegalService legalService;
    private final MessageService messages;

    @GetMapping("/{type}")
    public ResponseEntity<ApiResponse<LegalPageResponse>> getPage(@PathVariable String type) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"), legalService.getPage(type)));
    }
}