package dev.kumarnishant.finance.catalog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Validated
public class CatalogController {
  private final CatalogService service;
  public CatalogController(CatalogService service) { this.service = service; }

  @GetMapping("/api/v1/accounts")
  public List<CatalogService.AccountView> accounts(@AuthenticationPrincipal Jwt jwt) {
    return service.accounts(userId(jwt));
  }

  @PostMapping("/api/v1/accounts")
  @ResponseStatus(HttpStatus.CREATED)
  public CatalogService.AccountView createAccount(@AuthenticationPrincipal Jwt jwt,
      @Valid @RequestBody AccountRequest request) {
    return service.createAccount(userId(jwt), request);
  }

  @PutMapping("/api/v1/accounts/{id}")
  public CatalogService.AccountView updateAccount(@AuthenticationPrincipal Jwt jwt,
      @PathVariable @Min(1) Long id, @Valid @RequestBody AccountRequest request) {
    return service.updateAccount(userId(jwt), id, request);
  }

  @DeleteMapping("/api/v1/accounts/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void archiveAccount(@AuthenticationPrincipal Jwt jwt, @PathVariable @Min(1) Long id) {
    service.archiveAccount(userId(jwt), id);
  }

  @GetMapping("/api/v1/categories")
  public List<CatalogService.CategoryView> categories(@AuthenticationPrincipal Jwt jwt) {
    return service.categories(userId(jwt));
  }

  @PostMapping("/api/v1/categories")
  @ResponseStatus(HttpStatus.CREATED)
  public CatalogService.CategoryView createCategory(@AuthenticationPrincipal Jwt jwt,
      @Valid @RequestBody CategoryRequest request) {
    return service.createCategory(userId(jwt), request);
  }

  @PutMapping("/api/v1/categories/{id}")
  public CatalogService.CategoryView updateCategory(@AuthenticationPrincipal Jwt jwt,
      @PathVariable @Min(1) Long id, @Valid @RequestBody CategoryRequest request) {
    return service.updateCategory(userId(jwt), id, request);
  }

  @DeleteMapping("/api/v1/categories/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void archiveCategory(@AuthenticationPrincipal Jwt jwt, @PathVariable @Min(1) Long id) {
    service.archiveCategory(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    try { return Long.valueOf(jwt.getSubject()); }
    catch (NumberFormatException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }

  public record AccountRequest(
      @NotBlank @Size(max = 120) String name,
      @NotNull AccountType type,
      @Size(max = 120) String institutionName,
      @Pattern(regexp = "(?i)^[a-z]{3}$") String currency,
      @Digits(integer = 13, fraction = 2) BigDecimal openingBalance,
      boolean archived) {}

  public record CategoryRequest(
      @NotBlank @Size(max = 80) String name,
      @NotNull CategoryType type,
      @Min(1) Long parentId,
      @Pattern(regexp = "^#[0-9a-fA-F]{6}$") String color,
      @Size(max = 40) String icon,
      boolean archived) {}
}
