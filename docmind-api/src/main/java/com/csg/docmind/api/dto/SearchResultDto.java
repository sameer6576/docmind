package com.csg.docmind.api.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class SearchResultDto {
    private String query;
    private int totalMatches;

    private List<CitationDto> matches;

}
