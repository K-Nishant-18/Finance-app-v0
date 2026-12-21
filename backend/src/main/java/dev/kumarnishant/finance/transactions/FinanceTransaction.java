package dev.kumarnishant.finance.transactions;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "transactions")
public class FinanceTransaction {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @Column(name = "user_id", nullable = false)
  private Long userId;
  @Column(nullable = false, length = 120)
  private String description;
  @Column(nullable = false, length = 80)
  private String category;
  @Column(name = "account_name", length = 120)
  private String accountName;
  @Column(nullable = false, precision = 15, scale = 2)
  private BigDecimal amount;
  @Enumerated(EnumType.STRING) @Column(name = "transaction_type", nullable = false)
  private TransactionType type;
  @Column(name = "transaction_date", nullable = false)
  private LocalDate transactionDate;
  @Column(name = "payment_method", length = 40)
  private String paymentMethod;
  @Column(length = 500)
  private String notes;
  @Column(name = "is_recurring", nullable = false)
  private boolean recurring;
  @Column(name = "is_subscription", nullable = false)
  private boolean subscription;
  @Column(name = "is_tax_deductible", nullable = false)
  private boolean taxDeductible;

  protected FinanceTransaction() {}
  public FinanceTransaction(Long userId, TransactionRequest request) {
    this.userId = userId;
    update(request);
  }
  public void update(TransactionRequest request) {
    description = request.description().trim();
    category = request.category().trim();
    accountName = clean(request.accountName());
    amount = request.amount();
    type = request.type();
    transactionDate = request.transactionDate();
    paymentMethod = clean(request.paymentMethod());
    notes = clean(request.notes());
    recurring = request.recurring();
    subscription = request.subscription();
    taxDeductible = request.taxDeductible();
  }
  private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
  public Long getId() { return id; }
  public Long getUserId() { return userId; }
  public String getDescription() { return description; }
  public String getCategory() { return category; }
  public String getAccountName() { return accountName; }
  public BigDecimal getAmount() { return amount; }
  public TransactionType getType() { return type; }
  public LocalDate getTransactionDate() { return transactionDate; }
  public String getPaymentMethod() { return paymentMethod; }
  public String getNotes() { return notes; }
  public boolean isRecurring() { return recurring; }
  public boolean isSubscription() { return subscription; }
  public boolean isTaxDeductible() { return taxDeductible; }
}
