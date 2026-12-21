package dev.kumarnishant.finance.budgets;

import dev.kumarnishant.finance.catalog.CategoryType;
import dev.kumarnishant.finance.catalog.FinanceCategoryRepository;
import dev.kumarnishant.finance.transactions.TransactionRepository;
import dev.kumarnishant.finance.transactions.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class BudgetService {
  private final BudgetRepository budgets;
  private final FinanceCategoryRepository categories;
  private final TransactionRepository transactions;

  public BudgetService(BudgetRepository budgets, FinanceCategoryRepository categories, TransactionRepository transactions) {
    this.budgets = budgets;
    this.categories = categories;
    this.transactions = transactions;
  }

  @Transactional(readOnly = true)
  public BudgetSummary list(Long userId, String month) {
    LocalDate monthStart = monthStart(month);
    LocalDate nextMonth = monthStart.plusMonths(1);
    List<BudgetLine> items = budgets.findAllByUserIdAndBudgetMonthOrderByCategoryNameAsc(userId, monthStart)
        .stream().map(budget -> toLine(budget, monthStart, nextMonth)).toList();
    BigDecimal planned = items.stream().map(BudgetLine::plannedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    BigDecimal actual = items.stream().map(BudgetLine::actualAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    return new BudgetSummary(month, planned, actual, planned.subtract(actual), items);
  }

  public BudgetLine save(Long userId, BudgetRequest request) {
    String categoryName = request.categoryName().trim();
    if (!categories.existsByUserIdAndTypeAndNameIgnoreCase(userId, CategoryType.EXPENSE, categoryName)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an expense category in your account");
    }
    LocalDate monthStart = monthStart(request.month());
    BudgetPlan budget = budgets.findByUserIdAndBudgetMonthAndCategoryNameIgnoreCase(userId, monthStart, categoryName)
        .orElseGet(() -> new BudgetPlan(userId, monthStart, categoryName, request.plannedAmount()));
    budget.update(request.plannedAmount());
    BudgetPlan saved = budgets.save(budget);
    return toLine(saved, monthStart, monthStart.plusMonths(1));
  }

  public void delete(Long userId, Long id) {
    BudgetPlan budget = budgets.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found"));
    budgets.delete(budget);
  }

  private BudgetLine toLine(BudgetPlan budget, LocalDate start, LocalDate end) {
    BigDecimal actual = transactions.sumForUserCategoryAndTypeAndDateRange(
        budget.getUserId(), budget.getCategoryName(), TransactionType.EXPENSE, start, end);
    return new BudgetLine(budget.getId(), budget.getCategoryName(), start.toString().substring(0, 7),
        budget.getPlannedAmount(), actual, budget.getPlannedAmount().subtract(actual));
  }

  private LocalDate monthStart(String value) {
    try {
      return YearMonth.parse(value).atDay(1);
    } catch (DateTimeParseException | NullPointerException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Month must use YYYY-MM format");
    }
  }

  public record BudgetLine(Long id, String categoryName, String month, BigDecimal plannedAmount,
                           BigDecimal actualAmount, BigDecimal remainingAmount) {}
  public record BudgetSummary(String month, BigDecimal plannedTotal, BigDecimal actualTotal,
                              BigDecimal remainingTotal, List<BudgetLine> items) {}
}
