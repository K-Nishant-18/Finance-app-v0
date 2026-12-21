package dev.kumarnishant.finance.dashboard;

import dev.kumarnishant.finance.transactions.TransactionRepository;
import dev.kumarnishant.finance.transactions.TransactionResponse;
import dev.kumarnishant.finance.transactions.TransactionType;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
  private final TransactionRepository transactions;

  public DashboardService(TransactionRepository transactions) {
    this.transactions = transactions;
  }

  @Transactional(readOnly = true)
  public CommandCenterSummary commandCenter(Long userId) {
    LocalDate start = LocalDate.now().withDayOfMonth(1);
    LocalDate end = start.plusMonths(1);
    BigDecimal income = transactions.sumForUserAndTypeAndDateRange(userId, TransactionType.INCOME, start, end);
    BigDecimal expenses = transactions.sumForUserAndTypeAndDateRange(userId, TransactionType.EXPENSE, start, end);
    BigDecimal netCashFlow = income.subtract(expenses);
    BigDecimal savingsRate = income.signum() == 0
        ? BigDecimal.ZERO
        : netCashFlow.multiply(BigDecimal.valueOf(100)).divide(income, 2, RoundingMode.HALF_UP);
    List<TransactionResponse> recent = transactions.findTop6ByUserIdOrderByTransactionDateDescIdDesc(userId)
        .stream().map(TransactionResponse::from).toList();
    return new CommandCenterSummary(start, end.minusDays(1), income, expenses, netCashFlow, savingsRate,
        transactions.countByUserId(userId), recent);
  }

  public record CommandCenterSummary(LocalDate periodStart, LocalDate periodEnd, BigDecimal monthlyIncome,
      BigDecimal monthlyExpenses, BigDecimal netCashFlow, BigDecimal savingsRatePercent, long transactionCount,
      List<TransactionResponse> recentTransactions) {}
}
