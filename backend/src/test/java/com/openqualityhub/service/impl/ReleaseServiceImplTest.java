package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateReleaseRequest;
import com.openqualityhub.dto.request.UpdateReleaseRequest;
import com.openqualityhub.dto.response.ReleaseResponse;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.Release;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.mapper.ReleaseMapper;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.ReleaseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReleaseServiceImplTest {

    @Mock private ReleaseRepository releaseRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ReleaseMapper releaseMapper;

    @InjectMocks
    private ReleaseServiceImpl releaseService;

    private UUID releaseId;
    private UUID projectId;
    private Project project;
    private Release release;
    private ReleaseResponse mockResponse;

    @BeforeEach
    void setUp() {
        releaseId = UUID.randomUUID();
        projectId = UUID.randomUUID();

        project = Project.builder().name("Test Project").build();
        project.setId(projectId);

        release = Release.builder()
            .releaseVersion("1.0.0")
            .name("Initial Release")
            .description("First release")
            .status(Release.ReleaseStatus.PLANNING)
            .targetDate(LocalDate.of(2026, 12, 1))
            .project(project)
            .build();
        release.setId(releaseId);

        mockResponse = ReleaseResponse.builder()
            .id(releaseId)
            .releaseVersion("1.0.0")
            .name("Initial Release")
            .status("PLANNING")
            .projectId(projectId)
            .projectName("Test Project")
            .build();
    }

    // ---- Get By ID ----

    @Test
    void getById_shouldUseSoftDeleteAwareQuery() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);

        ReleaseResponse result = releaseService.getById(releaseId);

        assertNotNull(result);
        assertEquals("1.0.0", result.getReleaseVersion());
        assertEquals("Initial Release", result.getName());
        verify(releaseRepository).findByIdAndDeletedFalse(releaseId);
        verify(releaseRepository, never()).findById(any());
    }

    @Test
    void getById_shouldThrowWhenNotFound() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> releaseService.getById(releaseId));
    }

    @Test
    void getById_shouldReturnMappedResponse() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);

        ReleaseResponse result = releaseService.getById(releaseId);

        assertEquals(releaseId, result.getId());
        assertEquals(projectId, result.getProjectId());
        assertEquals("Test Project", result.getProjectName());
    }

    // ---- Get By Project ----

    @Test
    void getByProjectId_shouldReturnPaginatedResults() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<Release> releasePage = new PageImpl<>(List.of(release), pageable, 1);

        when(releaseRepository.findByProjectIdAndDeletedFalse(projectId, pageable)).thenReturn(releasePage);
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);

        Page<ReleaseResponse> result = releaseService.getByProjectId(projectId, pageable);

        assertEquals(1, result.getTotalElements());
        assertEquals("1.0.0", result.getContent().get(0).getReleaseVersion());
        verify(releaseRepository).findByProjectIdAndDeletedFalse(projectId, pageable);
    }

    @Test
    void getByProjectId_shouldReturnEmptyPageWhenNoReleases() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<Release> emptyPage = new PageImpl<>(List.of(), pageable, 0);

        when(releaseRepository.findByProjectIdAndDeletedFalse(projectId, pageable)).thenReturn(emptyPage);

        Page<ReleaseResponse> result = releaseService.getByProjectId(projectId, pageable);

        assertEquals(0, result.getTotalElements());
        assertTrue(result.getContent().isEmpty());
    }

    // ---- Get All ----

    @Test
    void getAll_shouldReturnPaginatedResults() {
        Pageable pageable = PageRequest.of(0, 20);
        Release release2 = Release.builder()
            .releaseVersion("2.0.0")
            .name("Second Release")
            .project(project)
            .build();
        release2.setId(UUID.randomUUID());

        ReleaseResponse response2 = ReleaseResponse.builder()
            .id(release2.getId())
            .releaseVersion("2.0.0")
            .name("Second Release")
            .build();

        Page<Release> releasePage = new PageImpl<>(List.of(release, release2), pageable, 2);

        when(releaseRepository.findByDeletedFalse(pageable)).thenReturn(releasePage);
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);
        when(releaseMapper.toResponse(release2)).thenReturn(response2);

        Page<ReleaseResponse> result = releaseService.getAll(pageable);

        assertEquals(2, result.getTotalElements());
        verify(releaseRepository).findByDeletedFalse(pageable);
    }

    @Test
    void getAll_shouldReturnEmptyPageWhenNoReleases() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<Release> emptyPage = new PageImpl<>(List.of(), pageable, 0);

        when(releaseRepository.findByDeletedFalse(pageable)).thenReturn(emptyPage);

        Page<ReleaseResponse> result = releaseService.getAll(pageable);

        assertTrue(result.getContent().isEmpty());
        assertEquals(0, result.getTotalElements());
    }

    @Test
    void getAll_shouldUseSoftDeleteAwareQuery() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<Release> page = new PageImpl<>(List.of(release), pageable, 1);

        when(releaseRepository.findByDeletedFalse(pageable)).thenReturn(page);
        when(releaseMapper.toResponse(any(Release.class))).thenReturn(mockResponse);

        releaseService.getAll(pageable);

        verify(releaseRepository).findByDeletedFalse(pageable);
        verify(releaseRepository, never()).findAll(pageable);
    }

    // ---- Create ----

    @Test
    void create_shouldCreateReleaseAndReturnResponse() {
        CreateReleaseRequest request = CreateReleaseRequest.builder()
            .projectId(projectId)
            .releaseVersion("2.0.0")
            .name("New Release")
            .description("Description")
            .targetDate(LocalDate.of(2027, 1, 15))
            .build();

        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.of(project));
        when(releaseRepository.existsByReleaseVersionAndProjectId("2.0.0", projectId)).thenReturn(false);
        when(releaseRepository.save(any(Release.class))).thenAnswer(inv -> {
            Release r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(releaseMapper.toResponse(any(Release.class))).thenReturn(mockResponse);

        ReleaseResponse result = releaseService.create(request);

        assertNotNull(result);
        verify(projectRepository).findByIdAndDeletedFalse(projectId);
        verify(releaseRepository).save(any(Release.class));
    }

    @Test
    void create_shouldThrowWhenProjectNotFound() {
        CreateReleaseRequest request = CreateReleaseRequest.builder()
            .projectId(projectId)
            .releaseVersion("2.0.0")
            .build();

        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> releaseService.create(request));
        verify(releaseRepository, never()).save(any());
    }

    @Test
    void create_shouldThrowWhenVersionAlreadyExists() {
        CreateReleaseRequest request = CreateReleaseRequest.builder()
            .projectId(projectId)
            .releaseVersion("1.0.0")
            .build();

        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.of(project));
        when(releaseRepository.existsByReleaseVersionAndProjectId("1.0.0", projectId)).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> releaseService.create(request));
        assertTrue(ex.getMessage().contains("1.0.0"));
        verify(releaseRepository, never()).save(any());
    }

    // ---- Update ----

    @Test
    void update_shouldUpdateFieldsAndReturnResponse() {
        UpdateReleaseRequest request = UpdateReleaseRequest.builder()
            .name("Updated Name")
            .description("Updated desc")
            .status("IN_PROGRESS")
            .targetDate(LocalDate.of(2027, 3, 1))
            .build();

        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseRepository.save(any(Release.class))).thenReturn(release);
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);

        ReleaseResponse result = releaseService.update(releaseId, request);

        assertNotNull(result);
        assertEquals("Updated Name", release.getName());
        assertEquals("Updated desc", release.getDescription());
        assertEquals(Release.ReleaseStatus.IN_PROGRESS, release.getStatus());
        verify(releaseRepository).save(release);
    }

    @Test
    void update_shouldThrowWhenReleaseNotFound() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
            () -> releaseService.update(releaseId, UpdateReleaseRequest.builder().name("x").build()));
    }

    @Test
    void update_shouldThrowWhenNewVersionAlreadyExists() {
        UpdateReleaseRequest request = UpdateReleaseRequest.builder()
            .releaseVersion("3.0.0")
            .build();

        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseRepository.existsByReleaseVersionAndProjectId("3.0.0", projectId)).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> releaseService.update(releaseId, request));
        verify(releaseRepository, never()).save(any());
    }

    @Test
    void update_shouldAllowSameVersionWithoutConflict() {
        UpdateReleaseRequest request = UpdateReleaseRequest.builder()
            .releaseVersion("1.0.0")
            .build();

        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseRepository.save(any(Release.class))).thenReturn(release);
        when(releaseMapper.toResponse(release)).thenReturn(mockResponse);

        ReleaseResponse result = releaseService.update(releaseId, request);

        assertNotNull(result);
        verify(releaseRepository).save(release);
    }

    // ---- Delete ----

    @Test
    void delete_shouldSoftDeleteRelease() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.of(release));
        when(releaseRepository.save(any(Release.class))).thenReturn(release);

        releaseService.delete(releaseId);

        assertTrue(release.isDeleted());
        verify(releaseRepository).save(release);
    }

    @Test
    void delete_shouldThrowWhenNotFound() {
        when(releaseRepository.findByIdAndDeletedFalse(releaseId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> releaseService.delete(releaseId));
        verify(releaseRepository, never()).save(any());
    }
}
