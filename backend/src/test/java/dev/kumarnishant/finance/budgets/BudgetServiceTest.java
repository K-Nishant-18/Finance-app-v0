package dev.kumarnishant.finance.budgets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.kumarnishant.finance.catalog.CategoryType;
import dev.kumarnishant.finance.catalog.FinanceCategoryRepository;
import dev.kumarnishant.finance.transactions.TransactionRepository;
import dev.kumarnishant.finance.transactions.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class BudgetServiceTest {
  @Mock BudgetRepository budgets;
  @Mock FinanceCategoryRepository categories;
  @Mock TransactionRepository transactions;
  @InjectMocks BudgetService service;

  @Test
  void totalsUseOnlyTheSelectedUsersExpenseTransactionsForMonth() {
    BudgetPlan plan = new BudgetPlan(7L, LocalDate.of(2026, 6, 1), "Dining", new BigDecimal("12000.00"));
    when(budgets.findAllByUserIdAndBudgetMonthOrderByCategoryNameAsc(7L, LocalDate.of(2026, 6, 1)))
        .thenReturn(List.of(plan));
    when(transactions.sumForUserCategoryAndTypeAndDateRange(7L, "Dining", TransactionType.EXPENSE,
        LocalDate.of(2026, 6, 1), LocalDate.of(2026, 7, 1))).thenReturn(new BigDecimal("4500.00"));

    BudgetService.BudgetSummary summary = service.list(7L, "2026-06");

    assertEquals(new BigDecimal("12000.00"), summary.plannedTotal());
    assertEquals(new BigDecimal("4500.00"), summary.actualTotal());
    assertEquals(new BigDecimal("7500.00"), summary.remainingTotal());
    verify(transactions).sumForUserCategoryAndTypeAndDateRange(7L, "Dining", TransactionType.EXPENSE,
        LocalDate.of(2026, 6, 1), LocalDate.of(2026, 7, 1));
  }

  @Test
  void cannotDeleteAnotherUsersBudget() {
    when(budgets.findByIdAndUserId(91L, 7L)).thenReturn(Optional.empty());

    ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> service.delete(7L, 91L));

    assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    verify(budgets).findByIdAndUserId(91L, 7L);
  }

  @Test
  void rejectsBudgetCategoriesNotOwnedByTheUser() {
    when(categories.existsByUserIdAndTypeAndNameIgnoreCase(7L, CategoryType.EXPENSE, "Dining"))
        .thenReturn(false);

    ResponseStatusException exception = assertThrows(ResponseStatusException.class,
        () -> service.save(7L, new BudgetRequest("Dining", "2026-06", new BigDecimal("12000.00"))));

    assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
  }
}
