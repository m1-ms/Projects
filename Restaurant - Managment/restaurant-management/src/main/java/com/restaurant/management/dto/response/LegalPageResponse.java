package com.restaurant.management.dto.response;

import java.util.List;

public record LegalPageResponse(String title, List<Section> sections) {

    public record Section(String heading, String text) {
    }
}