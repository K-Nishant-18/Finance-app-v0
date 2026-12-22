ALTER TABLE workspace_records
  DROP CHECK chk_workspace_records_resource,
  ADD CONSTRAINT chk_workspace_records_resource CHECK (
    resource IN ('GOAL', 'ASSET', 'LIABILITY', 'INVESTMENT', 'SUBSCRIPTION', 'TAX', 'DOCUMENT', 'INSIGHT', 'SETTINGS')
  );