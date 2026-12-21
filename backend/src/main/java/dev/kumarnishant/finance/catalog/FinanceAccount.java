package dev.kumarnishant.finance.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "accounts")
public class FinanceAccount {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @Column(name = "user_id", nullable = false)
  private Long userId;
  @Column(nullable = false, length = 120)
  private String name;
  @Enumerated(EnumType.STRING) @Column(name = "account_type", nullable = false, length = 24)
  private AccountType type;
  @Column(name = "institution_name", length = 120)
  private String institutionName;
  @Column(nullable = false, length = 3)
  private String currency;
  @Column(name = "opening_balance", nullable = false, precision = 15, scale = 2)
  private BigDecimal openingBalance;
  @Column(nullable = false)
  private boolean archived;

  protected FinanceAccount() {}
  public FinanceAccount(Long userId, CatalogController.AccountRequest request) {
    this.userId = userId;
    update(request);
  }
  public void update(CatalogController.AccountRequest request) {
    name = request.name().trim();
    type = request.type();
    institutionName = request.institutionName() == null || request.institutionName().isBlank() ? null : request.institutionName().trim();
    currency = request.currency() == null ? "INR" : request.currency().trim().toUpperCase(java.util.Locale.ROOT);
    openingBalance = request.openingBalance() == null ? BigDecimal.ZERO : request.openingBalance();
    archived = request.archived();
  }
  public Long getId() { return id; }
  public Long getUserId() { return userId; }
  public String getName() { return name; }
  public AccountType getType() { return type; }
  public String getInstitutionName() { return institutionName; }
  public String getCurrency() { return currency; }
  public BigDecimal getOpeningBalance() { return openingBalance; }
  public boolean isArchived() { return archived; }
}
