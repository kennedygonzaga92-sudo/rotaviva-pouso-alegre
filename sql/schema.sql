CREATE TABLE IF NOT EXISTS rotas_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  cidade TEXT NOT NULL DEFAULT 'Pouso Alegre',
  estado TEXT NOT NULL DEFAULT 'MG',
  origem_padrao TEXT NOT NULL,
  destino_padrao TEXT NOT NULL,
  distancia_km NUMERIC(6,2) NOT NULL CHECK (distancia_km > 0),
  desvio_padrao_km NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (desvio_padrao_km >= 0),
  duracao_min INTEGER NOT NULL CHECK (duracao_min > 0),
  horario_ida TIME,
  horario_volta TIME,
  janela_operacional TEXT NOT NULL CHECK (janela_operacional IN ('manha', 'comercial', 'noite')),
  capacidade_passageiros INTEGER NOT NULL DEFAULT 4 CHECK (capacidade_passageiros >= 1),
  capacidade_volumes INTEGER NOT NULL DEFAULT 6 CHECK (capacidade_volumes >= 0),
  ativa BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS planos_tarifas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  tipo_servico TEXT NOT NULL CHECK (tipo_servico IN ('passageiro', 'entrega')),
  modalidade TEXT NOT NULL CHECK (modalidade IN ('recorrente_semanal', 'recorrente_mensal', 'combinada_avulsa', 'lojista_pacote')),
  preco_brl NUMERIC(10,2) NOT NULL CHECK (preco_brl > 0),
  referencia_corrida_avulsa_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  dias_semana TEXT[] NOT NULL DEFAULT ARRAY['seg','ter','qua','qui','sex'],
  vagas_ou_volumes_consumidos INTEGER NOT NULL DEFAULT 1 CHECK (vagas_ou_volumes_consumidos >= 1),
  margem_minima_pct NUMERIC(5,2) NOT NULL DEFAULT 25.00,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS motoristas_veiculos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  telefone TEXT,
  veiculo_modelo TEXT NOT NULL,
  placa TEXT,
  consumo_km_litro NUMERIC(5,2) NOT NULL DEFAULT 12.00 CHECK (consumo_km_litro > 0),
  preco_combustivel_brl NUMERIC(6,2) NOT NULL DEFAULT 6.10 CHECK (preco_combustivel_brl > 0),
  custo_manutencao_km_brl NUMERIC(6,2) NOT NULL DEFAULT 0.45 CHECK (custo_manutencao_km_brl >= 0),
  custo_tempo_hora_brl NUMERIC(8,2) NOT NULL DEFAULT 22.00 CHECK (custo_tempo_hora_brl >= 0),
  capacidade_passageiros INTEGER NOT NULL DEFAULT 4 CHECK (capacidade_passageiros >= 1),
  capacidade_volumes INTEGER NOT NULL DEFAULT 6 CHECK (capacidade_volumes >= 0),
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'inativo')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rota_id UUID REFERENCES rotas_base(id) ON DELETE SET NULL,
  plano_id UUID REFERENCES planos_tarifas(id) ON DELETE SET NULL,
  motorista_id UUID REFERENCES motoristas_veiculos(id) ON DELETE SET NULL,
  cliente_nome TEXT NOT NULL,
  cliente_contato TEXT NOT NULL,
  tipo_servico TEXT NOT NULL CHECK (tipo_servico IN ('passageiro', 'entrega')),
  formato_acerto TEXT NOT NULL CHECK (formato_acerto IN ('plano_recorrente', 'viagem_combinada')),
  condicao_pagamento TEXT NOT NULL DEFAULT 'pix_combinado',
  origem TEXT NOT NULL,
  destino TEXT NOT NULL,
  data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  horario_ida TIME,
  horario_volta TIME,
  volumes_qtd INTEGER NOT NULL DEFAULT 1 CHECK (volumes_qtd >= 0),
  passageiros_qtd INTEGER NOT NULL DEFAULT 1 CHECK (passageiros_qtd >= 0),
  valor_acordado_brl NUMERIC(10,2) NOT NULL CHECK (valor_acordado_brl >= 0),
  custo_estimado_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  ganho_liquido_estimado_brl NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmado', 'em_rota', 'concluido', 'cancelado')),
  origem_anuncio TEXT,
  observacoes TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS excecoes_diarias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agendamento_id UUID NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  data_referencia DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo_excecao TEXT NOT NULL CHECK (tipo_excecao IN ('nao_vai_ida', 'nao_vai_volta', 'alteracao_horario', 'no_show', 'cancelamento_dia')),
  novo_horario TIME,
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS metricas_campanha (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_campanha TEXT NOT NULL,
  canal TEXT NOT NULL,
  segmentacao_regiao TEXT NOT NULL DEFAULT 'Pouso Alegre, MG',
  oferta_foco TEXT NOT NULL,
  data_referencia DATE NOT NULL DEFAULT CURRENT_DATE,
  gasto_anuncio_brl NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (gasto_anuncio_brl >= 0),
  cliques INTEGER NOT NULL DEFAULT 0 CHECK (cliques >= 0),
  contatos INTEGER NOT NULL DEFAULT 0 CHECK (contatos >= 0),
  fechamentos INTEGER NOT NULL DEFAULT 0 CHECK (fechamentos >= 0),
  receita_gerada_brl NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (receita_gerada_brl >= 0),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agendamentos_data_status ON agendamentos(data_inicio, status);
CREATE INDEX IF NOT EXISTS idx_agendamentos_rota ON agendamentos(rota_id);
CREATE INDEX IF NOT EXISTS idx_excecoes_data ON excecoes_diarias(data_referencia);
CREATE INDEX IF NOT EXISTS idx_metricas_data ON metricas_campanha(data_referencia);
