package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.DocumentResponseDto;
import com.example.enterprisehub.dto.PageResponseDto;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

public interface DocumentService {
    PageResponseDto<DocumentResponseDto> getDocuments(Pageable pageable);
    DocumentResponseDto uploadDocument(MultipartFile file);
    DocumentResponseDto getDocumentMetadata(Long id);
    Resource loadDocumentResource(Long id);
    void deleteDocument(Long id);
}
