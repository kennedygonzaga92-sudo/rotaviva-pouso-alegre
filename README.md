# RotaViva Pouso Alegre

Plataforma local de rotas fixas agendadas e entregas programadas em Pouso Alegre, MG — focada em maior previsibilidade, economia e margem líquida para passageiros, lojistas e motoristas.

## Estrutura inicial
- `sql/schema.sql` — Estrutura de tabelas e índices (rotas, planos, motoristas, agendamentos, exceções diárias e campanhas).
- `sql/seed.sql` — Dados iniciais de exemplo para Pouso Alegre.
- `src/lib/motorRotaViva.js` — Cálculo de custo, tarifa, margem mínima, exceções do dia e métricas de campanha.
- `src/components/RotaVivaPousoAlegre.jsx` — Protótipo interativo da interface.
