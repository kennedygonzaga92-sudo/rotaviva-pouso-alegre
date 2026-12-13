-- ============================================================================
-- ETAPA 3: CARTEIRA UBER WALLET, PIX, PIN DE EMBARQUE E CICLO DE CORRIDA
-- ============================================================================

ALTER TABLE agendamentos
  ADD COLUMN IF NOT EXISTS pin_embarque VARCHAR(4) DEFAULT lpad(floor(random() * 10000)::text, 4, '0'),
  ADD COLUMN IF NOT EXISTS status_pagamento VARCHAR(20) NOT NULL DEFAULT 'pendente'
    CHECK (status_pagamento IN ('pendente', 'pix_gerado', 'pago_carteira', 'estornado')),
  ADD COLUMN IF NOT EXISTS taxa_plataforma_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS repasse_motorista_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS txid_pix TEXT,
  ADD COLUMN IF NOT EXISTS avaliacao_cliente NUMERIC(2,1) DEFAULT 5.0;

CREATE TABLE IF NOT EXISTS carteiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motorista_id UUID REFERENCES motoristas_veiculos(id) ON DELETE CASCADE,
  titular_nome TEXT NOT NULL DEFAULT 'Motorista RotaViva PA',
  chave_pix TEXT NOT NULL DEFAULT '',
  tipo_chave_pix TEXT NOT NULL DEFAULT 'cpf' CHECK (tipo_chave_pix IN ('cpf', 'telefone', 'email', 'aleatoria')),
  saldo_disponivel_brl NUMERIC(12,2) NOT NULL DEFAULT 0,
  saldo_a_liberar_brl NUMERIC(12,2) NOT NULL DEFAULT 0,
  meta_diaria_brl NUMERIC(10,2) NOT NULL DEFAULT 250.00,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transacoes_financeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carteira_id UUID REFERENCES carteiras(id) ON DELETE CASCADE,
  agendamento_id UUID REFERENCES agendamentos(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('credito_corrida', 'bonus_meta', 'taxa_operacional', 'saque_pix', 'ajuste')),
  descricao TEXT NOT NULL,
  valor_bruto_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  taxa_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  valor_liquido_brl NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'concluido' CHECK (status IN ('pendente', 'concluido', 'falhou')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS repasses_pix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carteira_id UUID REFERENCES carteiras(id) ON DELETE CASCADE,
  chave_pix_destino TEXT NOT NULL,
  valor_brl NUMERIC(10,2) NOT NULL CHECK (valor_brl > 0),
  taxa_saque_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  comprovante_e2e TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pago' CHECK (status IN ('processando', 'pago', 'erro')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transacoes_carteira ON transacoes_financeiras(carteira_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_repasses_carteira ON repasses_pix(carteira_id, criado_em DESC);

INSERT INTO carteiras (titular_nome, chave_pix, tipo_chave_pix, saldo_disponivel_brl, saldo_a_liberar_brl, meta_diaria_brl)
SELECT 'Operacao RotaViva Pouso Alegre', '35999990000', 'telefone', 332.12, 95.00, 250.00
WHERE NOT EXISTS (SELECT 1 FROM carteiras);
