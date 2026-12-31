package com.csg.docmind.api.exception;

import com.csg.docmind.api.dto.ApiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: " + ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                             .body(ApiResponse.<Void>builder()
                                              .success(false)
                                              .message(ex.getMessage())
                                              .timestamp(LocalDateTime.now())
                                              .build()
                             );
    }

    @ExceptionHandler(DocumentProcessingException.class)
    public ResponseEntity<ApiResponse<Void>> handleProcessingError(DocumentProcessingException ex) {
        log.error("Document processing error: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT)
                             .body(ApiResponse.<Void>builder()
                                              .success(false)
                                              .message(ex.getMessage())
                                              .timestamp(LocalDateTime.now())
                                              .build()
                             );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Illegal arguments: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                             .body(ApiResponse.<Void>builder()
                                              .success(false)
                                              .message(ex.getMessage())
                                              .timestamp(LocalDateTime.now())
                                              .build()
                             );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        log.error("Unexpected error occurred", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                             .body(ApiResponse.<Void>builder()
                                              .success(false)
                                              .message("Unexpected error occurred")
                                              .timestamp(LocalDateTime.now())
                                              .build()
                             );
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
                                                                  HttpHeaders headers,
                                                                  HttpStatusCode status,
                                                                  WebRequest request) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errors.put(error.getField(), error.getDefaultMessage());
        }
        log.warn("Method arguments are not valid: {}", ex.getMessage());
        ApiResponse<Map<String, String>> body = ApiResponse.<Map<String, String>>builder()
                                                           .success(false)
                                                           .message("Validation failed")
                                                           .data(errors)
                                                           .timestamp(LocalDateTime.now())
                                                           .build();
        return handleExceptionInternal(ex, body, headers, status, request);
    }

    // wraps Spring's own errors (404, 405, bad JSON, upload too large) in ApiResponse
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex,
                                                             Object body,
                                                             HttpHeaders headers,
                                                             HttpStatusCode status,
                                                             WebRequest request) {
        if (!(body instanceof ApiResponse<?>)) {
            String message = body instanceof ProblemDetail problem ? problem.getDetail()
                    : ex instanceof ErrorResponse error ? error.getBody().getDetail()
                    : "Request could not be processed";
            log.warn("Request failed with {}: {}", status, ex.getMessage());
            body = ApiResponse.<Void>builder()
                              .success(false)
                              .message(message)
                              .timestamp(LocalDateTime.now())
                              .build();
        }
        return super.handleExceptionInternal(ex, body, headers, status, request);
    }
}
