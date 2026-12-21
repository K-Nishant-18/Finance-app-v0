package dev.kumarnishant.finance.budgets;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import java.time.YearMonth;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Validated
@RequestMapping("/api/v1/budgets")
public class BudgetController {
  private final BudgetService service;

  public BudgetController(BudgetService service) { this.service = service; }

  @GetMapping
  public BudgetService.BudgetSummary list(@AuthenticationPrincipal Jwt jwt,
      @RequestParam(required = false) @Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$") String month) {
    String selectedMonth = month == null ? YearMonth.now().toString() : month;
    return service.list(userId(jwt), selectedMonth);
  }

  @PutMapping
  public BudgetService.BudgetLine save(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BudgetRequest request) {
    return service.save(userId(jwt), request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable @Positive Long id) {
    service.delete(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    try { return Long.valueOf(jwt.getSubject()); }
    catch (NumberFormatException | NullPointerException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }
}
