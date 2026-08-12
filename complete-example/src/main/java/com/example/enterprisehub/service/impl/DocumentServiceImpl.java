package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.dto.DocumentResponseDto;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.entity.Document;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.exception.BadRequestException;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.mapper.UserMapper;
import com.example.enterprisehub.repository.DocumentRepository;
import com.example.enterprisehub.repository.UserRepository;
import com.example.enterprisehub.service.DocumentService;
import com.example.enterprisehub.storage.LocalFileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DocumentServiceImpl implements DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final LocalFileStorageService storageService;
    private final UserMapper userMapper;

    public DocumentServiceImpl(DocumentRepository documentRepository,
                               UserRepository userRepository,
                               LocalFileStorageService storageService,
                               UserMapper userMapper) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.userMapper = userMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<DocumentResponseDto> getDocuments(Pageable pageable) {
        return PageResponseDto.from(documentRepository.findAll(pageable).map(this::toDto));
    }

    @Override
    @Transactional
    public DocumentResponseDto uploadDocument(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty");
        }

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        String storagePath = storageService.storeFile(file, "documents");

        Document doc = Document.builder()
                .filename(file.getName())
                .originalFilename(file.getOriginalFilename() != null ? file.getOriginalFilename() : "document")
                .contentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream")
                .size(file.getSize())
                .storagePath(storagePath)
                .uploadedBy(currentUser)
                .build();

        Document saved = documentRepository.save(doc);

        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentResponseDto getDocumentMetadata(Long id) {
        Document doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", id));

        return toDto(doc);
    }

    private DocumentResponseDto toDto(Document doc) {
        return DocumentResponseDto.builder()
                .id(doc.getId())
                .filename(doc.getFilename())
                .originalFilename(doc.getOriginalFilename())
                .contentType(doc.getContentType())
                .size(doc.getSize())
                .uploadedBy(userMapper.toDto(doc.getUploadedBy()))
                .createdAt(doc.getCreatedAt())
                .build();
    }

    @Override
    public Resource loadDocumentResource(Long id) {
        Document doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", id));
        return storageService.loadFileAsResource(doc.getStoragePath());
    }

    @Override
    @Transactional
    public void deleteDocument(Long id) {
        Document doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", id));

        storageService.deleteFile(doc.getStoragePath());
        documentRepository.delete(doc);
    }
}
