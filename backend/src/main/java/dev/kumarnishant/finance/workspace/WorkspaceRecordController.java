package dev.kumarnishant.finance.workspace;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/workspace-records")
@Validated
public class WorkspaceRecordController {
  private final WorkspaceRecordService service;
  public WorkspaceRecordController(WorkspaceRecordService service) { this.service = service; }

  @GetMapping
  public List<WorkspaceRecordService.RecordView> list(@AuthenticationPrincipal Jwt jwt,
      @RequestParam String resource) {
    return service.list(userId(jwt), resource);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public WorkspaceRecordService.RecordView create(@AuthenticationPrincipal Jwt jwt,
      @RequestParam String resource, @Valid @RequestBody RecordRequest request) {
    return service.create(userId(jwt), resource, request.toServiceRequest());
  }

  @PutMapping("/{id}")
  public WorkspaceRecordService.RecordView update(@AuthenticationPrincipal Jwt jwt,
      @RequestParam String resource, @PathVariable @Min(1) Long id, @Valid @RequestBody RecordRequest request) {
    return service.update(userId(jwt), resource, id, request.toServiceRequest());
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@AuthenticationPrincipal Jwt jwt, @RequestParam String resource, @PathVariable @Min(1) Long id) {
    service.delete(userId(jwt), resource, id);
  }

  private Long userId(Jwt jwt) {
    try { return Long.valueOf(jwt.getSubject()); }
    catch (NumberFormatException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }

  public record RecordRequest(@NotBlank @Size(max = 160) String title,
      @DecimalMin("0.00") @Digits(integer = 13, fraction = 2) BigDecimal amount, LocalDate recordDate,
      @Size(max = 2000) String details) {
    WorkspaceRecordService.RecordRequest toServiceRequest() {
      return new WorkspaceRecordService.RecordRequest(title, amount, recordDate, details);
    }
  }
}
