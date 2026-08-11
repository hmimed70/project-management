package com.example.enterprisehub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentResponseDto {

    private Long id;
    private String filename;
    private String originalFilename;
    private String contentType;
    private Long size;
    private UserResponseDto uploadedBy;
    private OffsetDateTime createdAt;
}
