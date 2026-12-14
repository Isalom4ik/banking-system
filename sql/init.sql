CREATE TABLE IF NOT EXISTS transactions (
    id               UUID PRIMARY KEY,
    transaction_type VARCHAR(30)  NOT NULL
                     CHECK (transaction_type IN ('DEPOSIT','WITHDRAWAL','TRANSFER','PAYMENT')),
    amount           NUMERIC(19,4) NOT NULL CHECK (amount > 0),
    currency         VARCHAR(10)  NOT NULL
                     CHECK (currency IN ('KZT','USD','EUR')),
    status           VARCHAR(20)  NOT NULL
                     CHECK (status IN ('PENDING','COMPLETED','FAILED','CANCELLED')),
    transaction_date TIMESTAMPTZ  NOT NULL,
    description      TEXT,
    source_account   VARCHAR(50),
    target_account   VARCHAR(50)
);

CREATE INDEX IF NOT EXISTS idx_tx_date   ON transactions (transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions (status);
CREATE INDEX IF NOT EXISTS idx_tx_source ON transactions (source_account);
CREATE INDEX IF NOT EXISTS idx_tx_target ON transactions (target_account);