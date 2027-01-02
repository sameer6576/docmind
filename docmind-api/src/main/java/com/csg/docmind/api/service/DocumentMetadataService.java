package com.csg.docmind.api.service;

import com.csg.docmind.api.dto.DocumentMetadataDto;
import com.csg.docmind.api.dto.DocumentResponseDto;
import com.csg.docmind.api.entity.DocumentMetaData;
import com.csg.docmind.api.entity.DocumentStatus;
import com.csg.docmind.api.exception.DocumentProcessingException;
import com.csg.docmind.api.exception.ResourceNotFoundException;
import com.csg.docmind.api.repository.DocumentMetadataRepo;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;


@Service
@RequiredArgsConstructor
public class DocumentMetadataService implements SmartInitializingSingleton {

    private static final Logger log = LoggerFactory.getLogger(DocumentMetadataService.class);
    private final DocumentMetadataRepo documentMetadataRepo;
    private final DocumentParserService parserService;
    private final DocumentIngestionService ingestionService;

    private final JdbcTemplate jdbcTemplate;
    private final ModelMapper modelMapper;

    // runs before the web server starts, so no upload can be in progress yet.
    // assumes a single app instance per database
    @Override
    public void afterSingletonsInstantiated() {
        List<DocumentMetaData> interrupted = documentMetadataRepo.findByStatusIn(
                List.of(DocumentStatus.UPLOADING, DocumentStatus.PROCESSING));
        for (DocumentMetaData metaData : interrupted) {
            log.warn("Marking interrupted upload as failed: {}", metaData.getFilename());
            metaData.setStatus(DocumentStatus.FAILED);
            metaData.setErrorMessage("Upload was interrupted. Please upload the file again.");
            documentMetadataRepo.save(metaData);
        }
    }

    public DocumentResponseDto uploadAndProcess(MultipartFile file) {
        String fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        // reuse the row of an earlier failed upload, since filename is unique
        DocumentMetaData documentMetaData = documentMetadataRepo.findByFilename(fileName)
                                                                .orElseGet(() -> DocumentMetaData.builder()
                                                                                                 .filename(fileName)
                                                                                                 .build());

        if (documentMetaData.getId() != null && documentMetaData.getStatus() != DocumentStatus.FAILED) {
            throw new IllegalArgumentException("A document named " + fileName + " has already been uploaded");
        }

        documentMetaData.setContentType(contentType);
        documentMetaData.setFileSize(file.getSize());
        documentMetaData.setStatus(DocumentStatus.UPLOADING);
        documentMetaData.setErrorMessage(null);

        // save the document meta data

        DocumentMetaData savedDocumentMetaData = documentMetadataRepo.save(documentMetaData);

        int chunksCreated;
        try {
            // parse the file
            List<Document> parsedDocs = parserService.parse(file);

            // ingest service
            chunksCreated = ingestionService.ingest(savedDocumentMetaData, parsedDocs);
        } catch (Exception ex) {
            markFailed(savedDocumentMetaData, ex);
            if (ex instanceof DocumentProcessingException processingException) {
                throw processingException;
            }
            // not the file's fault: becomes a 500 with a generic message, details stay in the log
            throw new IllegalStateException("Failed to index document", ex);
        }


        return DocumentResponseDto.builder().id(savedDocumentMetaData.getId())
                                  .fileName(savedDocumentMetaData.getFilename())
                                  .fileSize(savedDocumentMetaData.getFileSize())
                                  .status(savedDocumentMetaData.getStatus()).chunksCreated(chunksCreated)
                                  .message("Document successfully processed and ingested").build();

    }

    private void markFailed(DocumentMetaData metaData, Exception ex) {
        String message = String.valueOf(ex.getMessage());
        metaData.setStatus(DocumentStatus.FAILED);
        // errorMessage column holds 1000 characters
        metaData.setErrorMessage(message.length() > 1000 ? message.substring(0, 1000) : message);
        documentMetadataRepo.save(metaData);
    }

    public List<DocumentResponseDto> uploadMultipleDocuments(List<MultipartFile> files) {

        List<DocumentResponseDto> responseDtos = new ArrayList<>();

        for (MultipartFile file : files) {
            // one bad file must not hide the results of the others
            try {
                responseDtos.add(uploadAndProcess(file));
            } catch (IllegalArgumentException | DocumentProcessingException ex) {
                responseDtos.add(failedResult(file, ex.getMessage()));
            } catch (Exception ex) {
                log.error("Upload failed: {}", file.getOriginalFilename(), ex);
                responseDtos.add(failedResult(file, "Failed to index document"));
            }
        }

        return responseDtos;
    }

    private DocumentResponseDto failedResult(MultipartFile file, String message) {
        return DocumentResponseDto.builder()
                                  .fileName(file.getOriginalFilename())
                                  .fileSize(file.getSize())
                                  .status(DocumentStatus.FAILED)
                                  .message(message)
                                  .build();
    }

    public List<DocumentMetadataDto> getAllDocuments() {

        List<DocumentMetaData> allDocuments = documentMetadataRepo.findAllByOrderByCreatedAtDesc();
        return allDocuments.stream()
                           .map(documentMetadata -> modelMapper.map(documentMetadata, DocumentMetadataDto.class))
                           .toList();

    }

    public DocumentMetadataDto getDocumentById(UUID id) {
        DocumentMetaData documentMetadata = documentMetadataRepo.findById(id)
                                                                .orElseThrow(() -> new ResourceNotFoundException("Document with given id not found !!"));
        return modelMapper.map(documentMetadata, DocumentMetadataDto.class);


    }

    @Transactional
    public void deleteDocument(UUID id) {
        DocumentMetaData documentMetadata = documentMetadataRepo.findById(id)
                                                                .orElseThrow(() -> new ResourceNotFoundException("Document with given id not found !!"));


        documentMetadataRepo.delete(documentMetadata);
        //delete the vector entries; a failure here rolls back the row delete too
        String deleteVectorsSql = "DELETE FROM vector_store WHERE metadata->>'documentId' = ?";
        int deletedCount = jdbcTemplate.update(deleteVectorsSql, id.toString());
        log.info("Deleted {} vector chunks for document id {} ", deletedCount, id);
    }
}
