package com.restaurant.management.service.impl;

import com.restaurant.management.dto.response.LegalPageResponse;
import com.restaurant.management.exception.ResourceNotFoundException;
import com.restaurant.management.service.LegalService;
import com.restaurant.management.util.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class LegalServiceImpl implements LegalService {

    private static final Set<String> TYPES = Set.of("terms", "privacy");
    private static final int SECTION_COUNT = 4;

    private final MessageService messages;

    @Override
    public LegalPageResponse getPage(String type) {
        if (!TYPES.contains(type)) {
            throw new ResourceNotFoundException("legal.notfound");
        }

        String prefix = "legal." + type + ".";

        List<LegalPageResponse.Section> sections = IntStream.rangeClosed(1, SECTION_COUNT)
                .mapToObj(number -> new LegalPageResponse.Section(
                        messages.get(prefix + number + ".heading"),
                        messages.get(prefix + number + ".text")))
                .toList();

        return new LegalPageResponse(messages.get(prefix + "title"), sections);
    }
}