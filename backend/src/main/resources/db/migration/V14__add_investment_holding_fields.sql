ALTER TABLE planning_records
  ADD COLUMN investment_type VARCHAR(24) NULL,
  ADD COLUMN investment_symbol VARCHAR(24) NULL,
  ADD COLUMN investment_institution VARCHAR(120) NULL,
  ADD COLUMN investment_quantity DECIMAL(18,6) NULL,
  ADD COLUMN monthly_contribution DECIMAL(15,2) NULL;