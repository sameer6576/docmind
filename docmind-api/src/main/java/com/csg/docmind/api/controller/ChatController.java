package com.csg.docmind.api.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/")
@Tag(
        name="Chat Management",
        description = "All chat related apis goes here."
)
public class ChatController {

    @PostMapping
    public ResponseEntity<String> chat(){
        return ResponseEntity.ok("This is jsut testing");
    }
}
