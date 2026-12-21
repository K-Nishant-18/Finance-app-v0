package dev.kumarnishant.finance.reports;

import dev.kumarnishant.finance.transactions.FinanceTransaction;
import dev.kumarnishant.finance.transactions.TransactionRepository;
import dev.kumarnishant.finance.transactions.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {
  private final TransactionRepository transactions;
  public ReportService(TransactionRepository transactions) { this.transactions = transactions; }

  @Transactional(readOnly = true)
  public Summary summary(Long userId, int months) { return summary(userId, months, null); }

  public Summary summary(Long userId, int months, String endMonth) {
    LocalDate currentMonth = endMonth == null ? LocalDate.now().withDayOfMonth(1) : YearMonth.parse(endMonth).atDay(1);
    LocalDate start = currentMonth.minusMonths(months - 1L);
    List<FinanceTransaction> rows = transactions
        .findAllByUserIdAndTransactionDateGreaterThanEqualAndTransactionDateLessThanOrderByTransactionDateAsc(
            userId, start, currentMonth.plusMonths(1));
    Map<YearMonth, MutableMonth> totals = new LinkedHashMap<>();
    for (int index = 0; index < months; index++) totals.put(YearMonth.from(start).plusMonths(index), new MutableMonth());
    Map<String, BigDecimal> expensesByCategory = new LinkedHashMap<>();
    BigDecimal income = BigDecimal.ZERO;
    BigDecimal expenses = BigDecimal.ZERO;
    for (FinanceTransaction row : rows) {
      MutableMonth month = totals.get(YearMonth.from(row.getTransactionDate()));
      if (month == null) continue;
      if (row.getType() == TransactionType.INCOME) {
        income = income.add(row.getAmount());
        month.income = month.income.add(row.getAmount());
      } else if (row.getType() == TransactionType.EXPENSE) {
        expenses = expenses.add(row.getAmount());
        month.expenses = month.expenses.add(row.getAmount());
        expensesByCategory.merge(row.getCategory(), row.getAmount(), BigDecimal::add);
      }
    }
    List<MonthSummary> monthly = totals.entrySet().stream()
        .map(entry -> new MonthSummary(entry.getKey().toString(), entry.getValue().income, entry.getValue().expenses,
            entry.getValue().income.subtract(entry.getValue().expenses)))
        .toList();
    List<CategorySummary> categorySummaries = expensesByCategory.entrySet().stream()
        .map(entry -> new CategorySummary(entry.getKey(), entry.getValue()))
        .sorted(Comparator.comparing(CategorySummary::amount).reversed()).toList();
    return new Summary(start, currentMonth.plusMonths(1).minusDays(1), income, expenses,
        income.subtract(expenses), rows.size(), monthly, categorySummaries);
  }

  private static final class MutableMonth {
    private BigDecimal income = BigDecimal.ZERO;
    private BigDecimal expenses = BigDecimal.ZERO;
  }

  public record MonthSummary(String month, BigDecimal income, BigDecimal expenses, BigDecimal netCashFlow) {}
  public record CategorySummary(String category, BigDecimal amount) {}
  public record Summary(LocalDate periodStart, LocalDate periodEnd, BigDecimal totalIncome, BigDecimal totalExpenses,
      BigDecimal netCashFlow, int transactionCount, List<MonthSummary> monthly, List<CategorySummary> expensesByCategory) {}
}
