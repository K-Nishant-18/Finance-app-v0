package dev.kumarnishant.finance.budgets;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "budgets")
public class BudgetPlan {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "user_id", nullable = false)
  private Long userId;

  @Column(name = "budget_month", nullable = false)
  private LocalDate budgetMonth;

  @Column(name = "category_name", nullable = false, length = 80)
  private String categoryName;

  @Column(name = "planned_amount", nullable = false, precision = 15, scale = 2)
  private BigDecimal plannedAmount;

  protected BudgetPlan() {}

  public BudgetPlan(Long userId, LocalDate budgetMonth, String categoryName, BigDecimal plannedAmount) {
    this.userId = userId;
    this.budgetMonth = budgetMonth;
    this.categoryName = categoryName;
    this.plannedAmount = plannedAmount;
  }

  public void update(BigDecimal amount) {
    plannedAmount = amount;
  }

  public Long getId() { return id; }
  public Long getUserId() { return userId; }
  public LocalDate getBudgetMonth() { return budgetMonth; }
  public String getCategoryName() { return categoryName; }
  public BigDecimal getPlannedAmount() { return plannedAmount; }
}
