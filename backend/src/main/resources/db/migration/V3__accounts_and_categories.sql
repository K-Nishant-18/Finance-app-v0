CREATE TABLE accounts (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  name VARCHAR(120) NOT NULL,
  account_type VARCHAR(24) NOT NULL,
  institution_name VARCHAR(120) NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  opening_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_accounts_user_name (user_id, name),
  KEY idx_accounts_user (user_id),
  CONSTRAINT fk_accounts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_accounts_type CHECK (account_type IN ('BANK', 'CREDIT_CARD', 'CASH', 'DEMAT', 'WALLET', 'OTHER')),
  CONSTRAINT chk_accounts_currency CHECK (currency REGEXP '^[A-Z]{3}$')
);

CREATE TABLE categories (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  parent_id BIGINT NULL,
  name VARCHAR(80) NOT NULL,
  category_type VARCHAR(16) NOT NULL,
  color VARCHAR(7) NULL,
  icon VARCHAR(40) NULL,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_user_type_name (user_id, category_type, name),
  KEY idx_categories_user (user_id),
  CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
  CONSTRAINT chk_categories_type CHECK (category_type IN ('INCOME', 'EXPENSE'))
);

INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Housing & utilities', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Food & dining', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Transport', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Shopping', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Health & wellness', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Other', 'EXPENSE' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Salary', 'INCOME' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Freelance', 'INCOME' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Interest & dividends', 'INCOME' FROM users;
INSERT INTO categories (user_id, name, category_type)
SELECT id, 'Other income', 'INCOME' FROM users;
