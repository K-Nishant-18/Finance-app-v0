package dev.kumarnishant.finance.reports;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/reports")
@Validated
public class ReportController {
  private final ReportService service;
  public ReportController(ReportService service) { this.service = service; }

  @GetMapping("/summary")
  public ReportService.Summary summary(@AuthenticationPrincipal Jwt jwt,
      @RequestParam(defaultValue = "6") @Min(1) @Max(24) int months,
      @RequestParam(required = false) @jakarta.validation.constraints.Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$") String endMonth) {
    try { return service.summary(Long.valueOf(jwt.getSubject()), months, endMonth); }
    catch (NumberFormatException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }
}
