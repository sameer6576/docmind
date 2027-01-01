package com.csg.docmind.api.repository;

import com.csg.docmind.api.entity.DocumentMetaData;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface DocumentMetadataRepo extends JpaRepository<DocumentMetaData, UUID> {

    Optional<DocumentMetaData> findByFilename(String filename);
}
