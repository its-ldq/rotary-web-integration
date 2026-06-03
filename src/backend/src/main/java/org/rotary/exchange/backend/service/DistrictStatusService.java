package org.rotary.exchange.backend.service;

import lombok.RequiredArgsConstructor;
import org.rotary.exchange.backend.exception.ResourceNotFoundException;
import org.rotary.exchange.backend.model.*;
import org.rotary.exchange.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DistrictStatusService {

    private final CampDistrictStatusRepository statusRepo;
    private final CampInstanceRepository instanceRepo;
    private final DistrictRepository districtRepo;

    public CampDistrictStatus getStatus(Integer campId, Integer districtId) {
        return statusRepo.findByCampInstanceIdAndDistrictId(campId, districtId)
                .orElseGet(() -> createDefaultStatus(campId, districtId));
    }

    @Transactional
    public CampDistrictStatus updateLocalStatusManual(Integer campId, Integer districtId, CampStatus desiredStatus) {
        CampInstance camp = instanceRepo.findById(campId)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", campId));
        CampStatus globalStatus = camp.getGlobalStatus();

        if (!isCompatible(globalStatus, desiredStatus)) {
            throw new IllegalArgumentException("Cannot set status " + desiredStatus +
                    " because Global Status is " + globalStatus);
        }

        CampDistrictStatus ds = getStatus(campId, districtId);
        ds.setLocalStatus(desiredStatus);
        return statusRepo.save(ds);
    }

    @Transactional
    public void recalculateAllLocalStatuses(Integer campId, CampStatus newGlobalStatus) {
        List<CampDistrictStatus> allStatuses = statusRepo.findByCampInstanceId(campId);

        for (CampDistrictStatus ds : allStatuses) {
            CampStatus currentLocal = ds.getLocalStatus();
            CampStatus calculated = calculateIntersection(newGlobalStatus, currentLocal);

            if (calculated != currentLocal) {
                ds.setLocalStatus(calculated);
            }
        }
        
        if (!allStatuses.isEmpty()) {
            statusRepo.saveAll(allStatuses);
        }
    }

    @Transactional
    public void initializeStatusesForNewDistrict(District district) {
        List<CampInstance> camps = instanceRepo.findAll();
        if (camps.isEmpty()) {
            return;
        }

        List<CampDistrictStatus> statuses = new ArrayList<>();
        for (CampInstance camp : camps) {
            CampDistrictStatus status = new CampDistrictStatus();
            status.setCampInstance(camp);
            status.setDistrict(district);
            status.setLocalStatus(camp.getGlobalStatus() != null ? camp.getGlobalStatus() : CampStatus.OPEN);
            statuses.add(status);
        }
        statusRepo.saveAll(statuses);
    }

    private CampDistrictStatus createDefaultStatus(Integer campId, Integer districtId) {
        CampInstance camp = instanceRepo.findById(campId)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", campId));
        District district = districtRepo.findById(districtId)
                .orElseThrow(() -> new ResourceNotFoundException("District", "id", districtId));

        CampDistrictStatus ds = new CampDistrictStatus();
        ds.setCampInstance(camp);
        ds.setDistrict(district);
        ds.setLocalStatus(camp.getGlobalStatus() != null ? camp.getGlobalStatus() : CampStatus.OPEN);
        return statusRepo.save(ds);
    }

    private boolean isCompatible(CampStatus global, CampStatus local) {
        return calculateIntersection(global, local) == local;
    }

    private CampStatus calculateIntersection(CampStatus global, CampStatus local) {
        // Handle CANCELLED, ARCHIVED and CLOSED
        if (global == CampStatus.CANCELLED || global == CampStatus.ARCHIVED || global == CampStatus.CLOSED) {
            return global;
        }
        
        boolean allowMale = allowsMale(global) && allowsMale(local);
        boolean allowFemale = allowsFemale(global) && allowsFemale(local);

        if (allowMale && allowFemale) return CampStatus.OPEN;
        if (!allowMale && allowFemale) return CampStatus.FEMALE_ONLY;
        if (allowMale && !allowFemale) return CampStatus.MALE_ONLY;
        return CampStatus.CLOSED;
    }

    private boolean allowsMale(CampStatus s) {
        return s == CampStatus.OPEN || s == CampStatus.MALE_ONLY;
    }

    private boolean allowsFemale(CampStatus s) {
        return s == CampStatus.OPEN || s == CampStatus.FEMALE_ONLY;
    }
}
