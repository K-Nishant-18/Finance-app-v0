package dev.kumarnishant.finance.transactions;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionResponse(Long id, String description, String category, String accountName,
    BigDecimal amount, TransactionType type, LocalDate transactionDate, String paymentMethod,
    String notes, boolean recurring, boolean subscription, boolean taxDeductible) {
  public static TransactionResponse from(FinanceTransaction transaction) {
    return new TransactionResponse(transaction.getId(), transaction.getDescription(), transaction.getCategory(),
        transaction.getAccountName(), transaction.getAmount(), transaction.getType(), transaction.getTransactionDate(),
        transaction.getPaymentMethod(), transaction.getNotes(), transaction.isRecurring(), transaction.isSubscription(),
        transaction.isTaxDeductible());
  }
}
