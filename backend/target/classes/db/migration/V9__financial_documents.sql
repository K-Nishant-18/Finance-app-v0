CREATE TABLE financial_documents (
 id BIGINT NOT NULL AUTO_INCREMENT, user_id BIGINT NOT NULL, file_name VARCHAR(255) NOT NULL,
 content_type VARCHAR(120) NOT NULL, file_size BIGINT NOT NULL, file_data LONGBLOB NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id), KEY idx_financial_documents_owner_created (user_id,created_at),
 CONSTRAINT fk_financial_documents_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 CONSTRAINT chk_financial_documents_size CHECK (file_size BETWEEN 1 AND 10485760)
);
