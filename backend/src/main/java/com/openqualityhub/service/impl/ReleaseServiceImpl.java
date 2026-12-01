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
import com.openqualityhub.service.ReleaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReleaseServiceImpl implements ReleaseService {

    private final ReleaseRepository releaseRepository;
    private final ProjectRepository projectRepository;
    private final ReleaseMapper releaseMapper;

    @Override
    public ReleaseResponse getById(UUID id) {
        Release release = releaseRepository.findByIdAndDeletedFalse(id)
            .orElseThrow(() -> new ResourceNotFoundException("Release", id));
        return releaseMapper.toResponse(release);
    }

    @Override
    public Page<ReleaseResponse> getByProjectId(UUID projectId, Pageable pageable) {
        return releaseRepository.findByProjectIdAndDeletedFalse(projectId, pageable)
            .map(releaseMapper::toResponse);
    }

    @Override
    public Page<ReleaseResponse> getAll(Pageable pageable) {
        return releaseRepository.findByDeletedFalse(pageable).map(releaseMapper::toResponse);
    }

    @Override
    @Transactional
    public ReleaseResponse create(CreateReleaseRequest request) {
        Project project = projectRepository.findByIdAndDeletedFalse(request.getProjectId())
            .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));

        if (releaseRepository.existsByReleaseVersionAndProjectId(request.getReleaseVersion(), project.getId())) {
            throw new IllegalArgumentException("A release with version '" + request.getReleaseVersion() + "' already exists in this project");
        }

        Release release = Release.builder()
            .project(project)
            .releaseVersion(request.getReleaseVersion())
            .name(request.getName())
            .description(request.getDescription())
            .targetDate(request.getTargetDate())
            .releaseNotes(request.getReleaseNotes())
            .build();

        return releaseMapper.toResponse(releaseRepository.save(release));
    }

    @Override
    @Transactional
    public ReleaseResponse update(UUID id, UpdateReleaseRequest request) {
        Release release = releaseRepository.findByIdAndDeletedFalse(id)
            .orElseThrow(() -> new ResourceNotFoundException("Release", id));

        if (request.getReleaseVersion() != null) {
            if (!request.getReleaseVersion().equals(release.getReleaseVersion())
                    && releaseRepository.existsByReleaseVersionAndProjectId(request.getReleaseVersion(), release.getProject().getId())) {
                throw new IllegalArgumentException("A release with version '" + request.getReleaseVersion() + "' already exists in this project");
            }
            release.setReleaseVersion(request.getReleaseVersion());
        }
        if (request.getName() != null) release.setName(request.getName());
        if (request.getDescription() != null) release.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            try {
                release.setStatus(Release.ReleaseStatus.valueOf(request.getStatus()));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid release status: " + request.getStatus());
            }
        }
        if (request.getTargetDate() != null) release.setTargetDate(request.getTargetDate());
        if (request.getActualDate() != null) release.setActualDate(request.getActualDate());
        if (request.getReleaseNotes() != null) release.setReleaseNotes(request.getReleaseNotes());

        return releaseMapper.toResponse(releaseRepository.save(release));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        Release release = releaseRepository.findByIdAndDeletedFalse(id)
            .orElseThrow(() -> new ResourceNotFoundException("Release", id));
        release.setDeleted(true);
        releaseRepository.save(release);
    }
}
