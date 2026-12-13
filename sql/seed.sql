INSERT INTO rotas_base (
  nome, origem_padrao, destino_padrao, distancia_km, desvio_padrao_km,
  duracao_min, horario_ida, horario_volta, janela_operacional,
  capacidade_passageiros, capacidade_volumes
) VALUES
(
  'Sao Cristovao -> Distrito Industrial',
  'Bairro Sao Cristovao, Pouso Alegre - MG',
  'Distrito Industrial, Pouso Alegre - MG',
  11.50, 2.00, 30, '07:00:00', '17:15:00', 'manha', 4, 4
),
(
  'Fatima -> Centro / Polos de Servico',
  'Bairro Fatima, Pouso Alegre - MG',
  'Centro, Pouso Alegre - MG',
  6.50, 1.50, 20, '07:30:00', '18:00:00', 'manha', 4, 5
),
(
  'Coletas & Entregas Comerciais Pouso Alegre',
  'Centro / Comercio Local, Pouso Alegre - MG',
  'Bairros Residenciais e Comerciais, Pouso Alegre - MG',
  8.00, 2.50, 35, '09:30:00', '15:30:00', 'comercial', 2, 10
);

INSERT INTO planos_tarifas (
  codigo, nome, tipo_servico, modalidade, preco_brl,
  referencia_corrida_avulsa_brl, dias_semana, vagas_ou_volumes_consumidos, margem_minima_pct
) VALUES
(
  'PASS_SEM_5D',
  'Rota Fixa Semanal (Seg a Sex - Ida e Volta)',
  'passageiro', 'recorrente_semanal', 95.00, 140.00,
  ARRAY['seg','ter','qua','qui','sex'], 1, 25.00
),
(
  'PASS_COMB_DIA',
  'Rota Combinada Avulsa (Trecho/Dia)',
  'passageiro', 'combinada_avulsa', 22.00, 28.00,
  ARRAY['seg','ter','qua','qui','sex','sab'], 1, 25.00
),
(
  'ENT_LOJ_PAC',
  'Pacote Lojista Agendado (10 Entregas)',
  'entrega', 'lojista_pacote', 150.00, 200.00,
  ARRAY['seg','ter','qua','qui','sex','sab'], 1, 30.00
),
(
  'ENT_COMB_AV',
  'Entrega Programada Combinada',
  'entrega', 'combinada_avulsa', 18.00, 24.00,
  ARRAY['seg','ter','qua','qui','sex','sab'], 1, 28.00
);
