package dev.kumarnishant.finance.transactions;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionRequest(
    @NotBlank @Size(max = 120) String description,
    @NotBlank @Size(max = 80) String category,
    @Size(max = 120) String accountName,
    @NotNull @DecimalMin("0.01") BigDecimal amount,
    @NotNull TransactionType type,
    @NotNull LocalDate transactionDate,
    @Size(max = 40) String paymentMethod,
    @Size(max = 500) String notes,
    boolean recurring,
    boolean subscription,
    boolean taxDeductible) {}
