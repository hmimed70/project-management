package com.example.enterprisehub.controller;

import com.example.enterprisehub.dto.ProjectResponseDto;
import com.example.enterprisehub.entity.ProjectStatus;
import com.example.enterprisehub.security.JwtService;
import com.example.enterprisehub.security.CustomUserDetailsService;
import com.example.enterprisehub.service.ProjectService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ProjectController.class)
class ProjectControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProjectService projectService;

    @MockBean
    private JwtService jwtService;

    @MockBean
    private CustomUserDetailsService userDetailsService;

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("GET /api/v1/projects/{id} - Should return project details")
    void getProjectById_Success() throws Exception {
        ProjectResponseDto dto = ProjectResponseDto.builder()
                .id(10L)
                .name("Cloud Portal")
                .description("Main Cloud Dashboard")
                .status(ProjectStatus.IN_PROGRESS)
                .build();

        when(projectService.getProjectById(10L)).thenReturn(dto);

        mockMvc.perform(get("/api/v1/projects/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.name").value("Cloud Portal"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }
}
