package dev.kumarnishant.finance.dashboard;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {
  private final DashboardService dashboard;

  public DashboardController(DashboardService dashboard) {
    this.dashboard = dashboard;
  }

  @GetMapping("/command-center")
  public DashboardService.CommandCenterSummary commandCenter(@AuthenticationPrincipal Jwt jwt) {
    try {
      return dashboard.commandCenter(Long.valueOf(jwt.getSubject()));
    } catch (NumberFormatException | NullPointerException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }
}
