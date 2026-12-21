CREATE TABLE workspace_records (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  resource VARCHAR(32) NOT NULL,
  title VARCHAR(160) NOT NULL,
  amount DECIMAL(15,2) NULL,
  record_date DATE NULL,
  details VARCHAR(2000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_workspace_records_owner_resource (user_id, resource, updated_at),
  CONSTRAINT fk_workspace_records_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_workspace_records_resource CHECK (resource IN ('GOAL', 'ASSET', 'LIABILITY', 'INVESTMENT', 'SUBSCRIPTION', 'TAX', 'DOCUMENT', 'INSIGHT')),
  CONSTRAINT chk_workspace_records_amount CHECK (amount IS NULL OR amount >= 0)
);
