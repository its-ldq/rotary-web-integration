package org.rotary.exchange.backend.scheduling;

import lombok.RequiredArgsConstructor;
import org.rotary.exchange.backend.service.CampManagementService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ArchiveScheduler {

    private final CampManagementService campManagementService;

    // Run once daily at 01:00 AM
    @Scheduled(cron = "0 0 1 * * *")
    public void runDailyArchive() {
        campManagementService.autoArchiveExpiredCamps();
    }
}
