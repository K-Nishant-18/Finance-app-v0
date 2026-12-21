package dev.kumarnishant.finance.transactions;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@RestController
@Validated
@RequestMapping("/api/v1/transactions")
public class TransactionController {
  private final TransactionService service;
  public TransactionController(TransactionService service) { this.service = service; }

  @GetMapping
  public Page<TransactionResponse> list(@AuthenticationPrincipal Jwt jwt,
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size,
      @RequestParam(required = false) TransactionType type,
      @RequestParam(required = false) @Size(max = 100) String q) {
    return service.list(userId(jwt), page, size, type, q);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public TransactionResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody TransactionRequest request) {
    return service.create(userId(jwt), request);
  }

  @PutMapping("/{id}")
  public TransactionResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable @Min(1) Long id,
      @Valid @RequestBody TransactionRequest request) {
    return service.update(userId(jwt), id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable @Min(1) Long id) {
    service.delete(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    try { return Long.valueOf(jwt.getSubject()); }
    catch (NumberFormatException exception) {
      throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }
}
