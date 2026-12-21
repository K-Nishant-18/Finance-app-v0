package dev.kumarnishant.finance.transactions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {
  @Mock TransactionRepository transactions;
  @InjectMocks TransactionService service;

  @Test
  void cannotUpdateAnotherUsersTransaction() {
    when(transactions.findByIdAndUserId(91L, 7L)).thenReturn(Optional.empty());
    ResponseStatusException exception = assertThrows(ResponseStatusException.class,
        () -> service.update(7L, 91L, request()));
    assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
  }

  @Test
  void cannotDeleteAnotherUsersTransaction() {
    when(transactions.findByIdAndUserId(91L, 7L)).thenReturn(Optional.empty());
    ResponseStatusException exception = assertThrows(ResponseStatusException.class,
        () -> service.delete(7L, 91L));
    assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    verify(transactions).findByIdAndUserId(91L, 7L);
  }

  private TransactionRequest request() {
    return new TransactionRequest("Lunch", "Dining", null, new java.math.BigDecimal("450.00"),
        TransactionType.EXPENSE, java.time.LocalDate.of(2026, 6, 1), null, null, false, false, false);
  }
}
