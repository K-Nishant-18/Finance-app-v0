CREATE TABLE goal_contributions (
 id BIGINT NOT NULL AUTO_INCREMENT, user_id BIGINT NOT NULL, goal_id BIGINT NOT NULL,
 amount DECIMAL(15,2) NOT NULL, contribution_date DATE NOT NULL, details VARCHAR(500) NOT NULL DEFAULT '',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id), KEY idx_goal_contributions_owner_goal_date (user_id,goal_id,contribution_date),
 CONSTRAINT fk_goal_contributions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 CONSTRAINT fk_goal_contributions_goal FOREIGN KEY (goal_id) REFERENCES planning_records(id) ON DELETE CASCADE,
 CONSTRAINT chk_goal_contribution_amount CHECK (amount > 0)
);
CREATE TABLE planning_balance_history (
 id BIGINT NOT NULL AUTO_INCREMENT, user_id BIGINT NOT NULL, record_id BIGINT NOT NULL,
 record_kind VARCHAR(16) NOT NULL, amount DECIMAL(15,2) NOT NULL, recorded_at DATE NOT NULL,
 PRIMARY KEY (id), KEY idx_balance_history_owner_record_date (user_id,record_id,recorded_at),
 CONSTRAINT fk_balance_history_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 CONSTRAINT fk_balance_history_record FOREIGN KEY (record_id) REFERENCES planning_records(id) ON DELETE CASCADE,
 CONSTRAINT chk_balance_history_kind CHECK (record_kind IN ('ASSET','LIABILITY','INVESTMENT')),
 CONSTRAINT chk_balance_history_amount CHECK (amount >= 0)
);
