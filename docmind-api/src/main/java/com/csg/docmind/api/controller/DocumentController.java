package com.csg.docmind.api.controller;

import com.csg.docmind.api.dto.ApiResponse;
import com.csg.docmind.api.dto.ChunkPageDto;
import com.csg.docmind.api.dto.DocumentMetadataDto;
import com.csg.docmind.api.dto.DocumentResponseDto;
import com.csg.docmind.api.entity.DocumentStatus;
import com.csg.docmind.api.service.DocumentMetadataService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
@Tag(
        name = "Document Management",
        description = "Endpoints for uploading, listing and managing documents and their vector embeddings."
)
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentMetadataService documentService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload and index a document(PDF, DOCX, TEXT, MD, CSV)",
            description = "This api is used to upload document"
    )
    public ResponseEntity<ApiResponse<DocumentResponseDto>> uploadDocument(
            @RequestParam("file") MultipartFile file
    ) {
        DocumentResponseDto documentResponseDto = documentService.uploadAndProcess(file);

        return ResponseEntity.status(HttpStatus.CREATED)
                             .body(ApiResponse.<DocumentResponseDto>builder()
                                              .success(true)
                                              .data(documentResponseDto)
                                              .timestamp(LocalDateTime.now())
                                              .message("Documents uploaded and indexed successfully")
                                              .build()
                             );
    }

    @PostMapping(value = "/upload-multiple", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload and index multiple documents simultaneously",
            description = "This api is used to upload and index multiple documents."
    )
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> uploadMultiple(@RequestParam("files") List<MultipartFile> files) {
        List<DocumentResponseDto> responseDtos = documentService.uploadMultipleDocuments(files);
        long failed = responseDtos.stream()
                                  .filter(dto -> dto.getStatus() == DocumentStatus.FAILED)
                                  .count();
        String message = failed == 0 ? "Documents uploaded successfully"
                : failed + " of " + responseDtos.size() + " documents failed to upload";
        return ResponseEntity.status(failed == 0 ? HttpStatus.CREATED : HttpStatus.MULTI_STATUS)
                             .body(
                                     ApiResponse.<List<DocumentResponseDto>>
                                                        builder()
                                                .message(message)
                                                .success(failed == 0)
                                                .timestamp(LocalDateTime.now())
                                                .data(responseDtos)
                                                .build()
                             );
    }

    //    list all uploaded documents
//    Method for admin
    @GetMapping
    @Operation(summary = "List all uploaded documents and their indexing status")
    public ResponseEntity<ApiResponse<List<DocumentMetadataDto>>> getAllDocuments() {
        java.util.List<DocumentMetadataDto> documents = documentService.getAllDocuments();
        return ResponseEntity.ok(
                ApiResponse.<List<DocumentMetadataDto>>
                                   builder()
                           .message("All documents is here")
                           .success(true)
                           .timestamp(LocalDateTime.now())
                           .data(documents)
                           .build()
        );
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get metadata of a specific document by ID")
    public ResponseEntity<ApiResponse<DocumentMetadataDto>> getDocumentById(@PathVariable UUID id) {
        DocumentMetadataDto document = documentService.getDocumentById(id);
        return ResponseEntity.ok(
                ApiResponse.<DocumentMetadataDto>
                                   builder()
                           .message("Single document is here")
                           .success(true)
                           .timestamp(LocalDateTime.now())
                           .data(document)
                           .build()
        );
    }

    @GetMapping("/{id}/chunks")
    @Operation(summary = "List the indexed chunks of a document, optionally only those containing some text")
    public ResponseEntity<ApiResponse<ChunkPageDto>> getChunks(
            @PathVariable UUID id,
            @RequestParam(name = "q", defaultValue = "") String text,
            @RequestParam(defaultValue = "0") int offset,
            @RequestParam(defaultValue = "50") int limit
    ) {
        return ResponseEntity.ok(
                ApiResponse.<ChunkPageDto>
                                   builder()
                           .message("Document chunks")
                           .success(true)
                           .timestamp(LocalDateTime.now())
                           .data(documentService.getChunks(id, text, offset, limit))
                           .build()
        );
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a document and purge its vector embeddings from vector store")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(@PathVariable UUID id) {
        documentService.deleteDocument(id);
        return ResponseEntity.ok(
                ApiResponse.<Void>
                                   builder()
                           .message("Document deleted successfully")
                           .success(true)
                           .timestamp(LocalDateTime.now())
                           .data(null)
                           .build()
        );
    }
}
