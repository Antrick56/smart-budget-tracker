CREATE TABLE IF NOT EXISTS public.blockchain_records (
  id                  SERIAL PRIMARY KEY,
  transaction_id      INTEGER NOT NULL UNIQUE
                        REFERENCES public.transactions(id) ON DELETE CASCADE,
  record_hash         VARCHAR(64) NOT NULL,
  blockchain_tx_hash  VARCHAR(66),
  block_number        BIGINT,
  status              VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blockchain_records_transaction_id
  ON public.blockchain_records (transaction_id);

CREATE INDEX IF NOT EXISTS idx_blockchain_records_status
  ON public.blockchain_records (status);
