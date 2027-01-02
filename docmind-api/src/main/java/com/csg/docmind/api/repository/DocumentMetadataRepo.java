package com.csg.docmind.api.repository;

import com.csg.docmind.api.dto.DocumentResponseDto;
import com.csg.docmind.api.entity.DocumentMetaData;
import com.csg.docmind.api.entity.DocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocumentMetadataRepo extends JpaRepository<DocumentMetaData, UUID> {

    Optional<DocumentMetaData> findByFilename(String filename);

    List<DocumentMetaData> findByStatusIn(Collection<DocumentStatus> statuses);

    List<DocumentMetaData> findAllByOrderByCreatedAtDesc();
}
