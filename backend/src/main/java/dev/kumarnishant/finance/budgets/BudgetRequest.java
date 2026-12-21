package dev.kumarnishant.finance.budgets;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record BudgetRequest(
    @NotBlank @Size(max = 80) String categoryName,
    @NotBlank @Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$") String month,
    @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal plannedAmount) {}
