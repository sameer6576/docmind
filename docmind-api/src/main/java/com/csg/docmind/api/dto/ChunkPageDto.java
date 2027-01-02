package com.csg.docmind.api.dto;

import java.util.List;

/** {@code total} counts every chunk that matches the filter, not only the ones returned. */
public record ChunkPageDto(long total, List<ChunkDto> chunks) {
}
