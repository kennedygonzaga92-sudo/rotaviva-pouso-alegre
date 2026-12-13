import React, { useEffect, useMemo, useState } from "react";
import {
  simularViabilidadeRota,
  calcularAgendaComExcecoes,
  avaliarCampanhaLocal,
} from "../lib/motorRotaViva";
import {
  listarRotasBase,
  listarPlanosTarifas,
  listarMotoristasAtivos,
  listarAgendamentos,
  criarAgendamento,
  atualizarStatusAgendamento,
  registrarExcecaoDiaria,
  listarMetricasCampanha,
  registrarMetricaCampanha,
} from "../lib/servicosSupabase";

const ROTAS_FALLBACK = [
  {
    id: "r-sao-cristovao-di",
    nome: "São Cristóvão → Distrito Industrial",
    origem_padrao: "Bairro São Cristóvão, Pouso Alegre - MG",
    destino_padrao: "Distrito Industrial, Pouso Alegre - MG",
    distancia_km: 11.5,
    desvio_padrao_km: 2.0,
    duracao_min: 30,
    horario_ida: "07:00",
    horario_volta: "17:15",
    capacidade_passageiros: 4,
    capacidade_volumes: 4,
  },
  {
    id: "r-fatima-centro",
    nome: "Fátima → Centro / Polos de Serviço",
    origem_padrao: "Bairro Fátima, Pouso Alegre - MG",
    destino_padrao: "Centro, Pouso Alegre - MG",
    distancia_km: 6.5,
    desvio_padrao_km: 1.5,
    duracao_min: 20,
    horario_ida: "07:30",
    horario_volta: "18:00",
    capacidade_passageiros: 4,
    capacidade_volumes: 5,
  },
  {
    id: "r-comercial-pa",
    nome: "Coletas & Entregas Comerciais Pouso Alegre",
    origem_padrao: "Centro / Comércio Local, Pouso Alegre - MG",
    destino_padrao: "Bairros Residenciais e Comerciais, Pouso Alegre - MG",
    distancia_km: 8.0,
    desvio_padrao_km: 2.5,
    duracao_min: 35,
    horario_ida: "09:30",
    horario_volta: "15:30",
    capacidade_passageiros: 2,
    capacidade_volumes: 10,
  },
];

const PLANOS_FALLBACK = [
  {
    id: "p-pass-sem",
    codigo: "PASS_SEM_5D",
    nome: "Rota Fixa Semanal (Seg a Sex - Ida e Volta)",
    tipo_servico: "passageiro",
    modalidade: "recorrente_semanal",
    preco_brl: 95,
    referencia_corrida_avulsa_brl: 140,
    margem_minima_pct: 25,
  },
  {
    id: "p-pass-comb",
    codigo: "PASS_COMB_DIA",
    nome: "Rota Combinada Avulsa (Trecho/Dia)",
    tipo_servico: "passageiro",
    modalidade: "combinada_avulsa",
    preco_brl: 22,
    referencia_corrida_avulsa_brl: 28,
    margem_minima_pct: 25,
  },
  {
    id: "p-ent-loj",
    codigo: "ENT_LOJ_PAC",
    nome: "Pacote Lojista Agendado (10 Entregas)",
    tipo_servico: "entrega",
    modalidade: "lojista_pacote",
    preco_brl: 150,
    referencia_corrida_avulsa_brl: 200,
    margem_minima_pct: 30,
  },
  {
    id: "p-ent-comb",
    codigo: "ENT_COMB_AV",
    nome: "Entrega Programada Combinada",
    tipo_servico: "entrega",
    modalidade: "combinada_avulsa",
    preco_brl: 18,
    referencia_corrida_avulsa_brl: 24,
    margem_minima_pct: 28,
  },
];

const MOTORISTA_FALLBACK = {
  id: "m-1",
  nome: "Operador Local Pouso Alegre",
  veiculo_modelo: "Passeio / Utilitário Local",
  consumo_km_litro: 12,
  preco_combustivel_brl: 6.1,
  custo_manutencao_km_brl: 0.45,
  custo_tempo_hora_brl: 22,
  capacidade_passageiros: 4,
  capacidade_volumes: 6,
};

const AGENDAMENTOS_INICIAIS = [
  {
    id: "ag-1",
    cliente_nome: "Lucas Andrade",
    cliente_contato: "(35) 99900-1122",
    tipo_servico: "passageiro",
    formato_acerto: "plano_recorrente",
    condicao_pagamento: "pix_semanal_antecipado",
    origem: "Bairro São Cristóvão, Pouso Alegre - MG",
    destino: "Distrito Industrial, Pouso Alegre - MG",
    horario_ida: "07:00",
    horario_volta: "17:15",
    passageiros_qtd: 1,
    volumes_qtd: 0,
    valor_acordado_brl: 95,
    custo_estimado_brl: 48,
    status: "confirmado",
  },
  {
    id: "ag-2",
    cliente_nome: "Empório Minas Centro",
    cliente_contato: "(35) 99811-3344",
    tipo_servico: "entrega",
    formato_acerto: "viagem_combinada",
    condicao_pagamento: "acerto_por_lote_pix",
    origem: "Centro, Pouso Alegre - MG",
    destino: "Jardim Guanabara / Santa Edwiges, Pouso Alegre - MG",
    horario_ida: "09:30",
    horario_volta: "11:00",
    passageiros_qtd: 0,
    volumes_qtd: 4,
    valor_acordado_brl: 72,
    custo_estimado_brl: 34,
    status: "confirmado",
  },
];

const CAMPANHAS_INICIAIS = [
  {
    id: "c-1",
    nome_campanha: "Rota Fixa Distrito Industrial - PA",
    canal: "Meta Ads / WhatsApp Local",
    segmentacao_regiao: "Pouso Alegre, MG (Raio 10 km)",
    oferta_foco: "Plano semanal com economia frente à corrida avulsa",
    gasto_anuncio_brl: 90,
    cliques: 145,
    contatos: 24,
    fechamentos: 5,
    receita_gerada_brl: 475,
  },
];

export default function RotaVivaPousoAlegre() {
  const [aba, setAba] = useState("simular");
  const [rotas, setRotas] = useState(ROTAS_FALLBACK);
  const [planos, setPlanos] = useState(PLANOS_FALLBACK);
  const [motoristas, setMotoristas] = useState([MOTORISTA_FALLBACK]);
  const [agendamentos, setAgendamentos] = useState(AGENDAMENTOS_INICIAIS);
  const [excecoesHoje, setExcecoesHoje] = useState([]);
  const [campanhas, setCampanhas] = useState(CAMPANHAS_INICIAIS);
  const [mensagem, setMensagem] = useState("");

  const [rotaId, setRotaId] = useState(ROTAS_FALLBACK[0].id);
  const [planoId, setPlanoId] = useState(PLANOS_FALLBACK[0].id);
  const [clienteNome, setClienteNome] = useState("");
  const [clienteContato, setClienteContato] = useState("");
  const [condicaoPagamento, setCondicaoPagamento] = useState("pix_combinado");
  const [ocupacaoPass, setOcupacaoPass] = useState(2);
  const [volumesQtd, setVolumesQtd] = useState(1);

  const [novaCampNome, setNovaCampNome] = useState("");
  const [novaCampGasto, setNovaCampGasto] = useState(50);
  const [novaCampCliques, setNovaCampCliques] = useState(80);
  const [novaCampContatos, setNovaCampContatos] = useState(12);
  const [novaCampFechamentos, setNovaCampFechamentos] = useState(2);
  const [novaCampReceita, setNovaCampReceita] = useState(190);

  useEffect(() => {
    let ativo = true;
    async function carregarDados() {
      try {
        const [rData, pData, mData, aData, cData] = await Promise.all([
          listarRotasBase(),
          listarPlanosTarifas(),
          listarMotoristasAtivos(),
          listarAgendamentos(),
          listarMetricasCampanha(),
        ]);
        if (!ativo) return;
        if (rData.length) {
          setRotas(rData);
          setRotaId(rData[0].id);
        }
        if (pData.length) {
          setPlanos(pData);
          setPlanoId(pData[0].id);
        }
        if (mData.length) setMotoristas(mData);
        if (aData.length) setAgendamentos(aData);
        if (cData.length) setCampanhas(cData);
      } catch {
        // Mantém fallback local quando Supabase ainda não está conectado
      }
    }
    carregarDados();
    return () => {
      ativo = false;
    };
  }, []);

  const rotaAtual = useMemo(
    () => rotas.find((r) => r.id === rotaId) || rotas[0],
    [rotas, rotaId]
  );
  const planoAtual = useMemo(
    () => planos.find((p) => p.id === planoId) || planos[0],
    [planos, planoId]
  );
  const motoristaAtual = motoristas[0] || MOTORISTA_FALLBACK;

  const simulacao = useMemo(
    () =>
      simularViabilidadeRota({
        rota: rotaAtual,
        plano: planoAtual,
        motorista: motoristaAtual,
        ocupacaoPassageiros: ocupacaoPass,
        volumesAgendados: volumesQtd,
      }),
    [rotaAtual, planoAtual, motoristaAtual, ocupacaoPass, volumesQtd]
  );

  const agendaProcessada = useMemo(
    () => calcularAgendaComExcecoes(agendamentos, excecoesHoje),
    [agendamentos, excecoesHoje]
  );

  async function handleSalvarAgendamento(e) {
    e.preventDefault();
    if (!clienteNome.trim() || !clienteContato.trim()) {
      setMensagem("Informe nome e contato para registrar o agendamento.");
      return;
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const rotaIdValido = rotaAtual?.id && uuidRegex.test(String(rotaAtual.id)) ? rotaAtual.id : null;
    const planoIdValido = planoAtual?.id && uuidRegex.test(String(planoAtual.id)) ? planoAtual.id : null;
    const motoristaIdValido = motoristaAtual?.id && uuidRegex.test(String(motoristaAtual.id)) ? motoristaAtual.id : null;

    const payload = {
      rota_id: rotaIdValido,
      plano_id: planoIdValido,
      motorista_id: motoristaIdValido,
      cliente_nome: clienteNome.trim(),
      cliente_contato: clienteContato.trim(),
      tipo_servico: planoAtual?.tipo_servico || "passageiro",
      formato_acerto:
        planoAtual?.modalidade?.startsWith("recorrente") ||
        planoAtual?.modalidade === "lojista_pacote"
          ? "plano_recorrente"
          : "viagem_combinada",
      condicao_pagamento: condicaoPagamento,
      origem: rotaAtual?.origem_padrao || "Pouso Alegre, MG",
      destino: rotaAtual?.destino_padrao || "Pouso Alegre, MG",
      horario_ida: rotaAtual?.horario_ida || "07:00",
      horario_volta: rotaAtual?.horario_volta || "17:30",
      passageiros_qtd: planoAtual?.tipo_servico === "passageiro" ? Number(ocupacaoPass) : 0,
      volumes_qtd: planoAtual?.tipo_servico === "entrega" ? Number(volumesQtd) : 0,
      valor_acordado_brl: simulacao.receitaTotal,
      custo_estimado_brl: simulacao.custoDetalhado.custoTotal,
      ganho_liquido_estimado_brl: simulacao.lucroLiquidoEstimado,
      status: "confirmado",
    };

    try {
      const criado = await criarAgendamento(payload);
      setAgendamentos((prev) => [{ ...payload, id: criado?.id || `local-${Date.now()}` }, ...prev]);
      setClienteNome("");
      setClienteContato("");
      setMensagem("Agendamento registrado na agenda.");
      setAba("motorista");
    } catch (err) {
      console.error("Erro ao salvar agendamento:", err);
      const detalhe = err?.message || err?.details || err?.hint || JSON.stringify(err);
      setMensagem(`Erro ao salvar: ${detalhe}`);
    }
  }

  async function handleExcecao(agendamentoId, tipoExcecao) {
    if (!tipoExcecao) {
      setExcecoesHoje((prev) => prev.filter((item) => item.agendamento_id !== agendamentoId));
      setMensagem("Exceção removida para o dia.");
      return;
    }
    const novaExc = await registrarExcecaoDiaria({
      agendamento_id: agendamentoId,
      tipo_excecao: tipoExcecao,
    });
    setExcecoesHoje((prev) => [
      ...prev.filter((item) => item.agendamento_id !== agendamentoId),
      { ...novaExc, agendamento_id: agendamentoId, tipo_excecao: tipoExcecao },
    ]);
    setMensagem(`Exceção aplicada: ${tipoExcecao}.`);
  }

  async function handleStatus(agendamentoId, novoStatus) {
    await atualizarStatusAgendamento(agendamentoId, novoStatus);
    setAgendamentos((prev) =>
      prev.map((item) => (item.id === agendamentoId ? { ...item, status: novoStatus } : item))
    );
  }

  async function handleAdicionarCampanha(e) {
    e.preventDefault();
    if (!novaCampNome.trim()) return;
    const nova = {
      nome_campanha: novaCampNome.trim(),
      canal: "Anúncio Local Pouso Alegre",
      segmentacao_regiao: "Pouso Alegre, MG",
      oferta_foco: planoAtual?.nome || "Rota fixa / entrega agendada",
      gasto_anuncio_brl: Number(novaCampGasto),
      cliques: Number(novaCampCliques),
      contatos: Number(novaCampContatos),
      fechamentos: Number(novaCampFechamentos),
      receita_gerada_brl: Number(novaCampReceita),
    };
    const gravada = await registrarMetricaCampanha(nova);
    setCampanhas((prev) => [{ ...nova, id: gravada?.id || `c-${Date.now()}` }, ...prev]);
    setNovaCampNome("");
    setMensagem("Métrica de campanha registrada.");
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 980, margin: "0 auto", padding: 16 }}>
      <h1>RotaViva Pouso Alegre</h1>
      <p>Rotas fixas agendadas e entregas programadas em Pouso Alegre, MG.</p>

      {mensagem && (
        <div style={{ padding: 10, background: "#eef6ff", border: "1px solid #90cdf4", marginBottom: 12 }}>
          {mensagem}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button type="button" onClick={() => setAba("simular")}>1. Simular & Agendar</button>
        <button type="button" onClick={() => setAba("motorista")}>2. Painel do Motorista</button>
        <button type="button" onClick={() => setAba("campanhas")}>3. Campanhas Pouso Alegre</button>
      </div>

      {aba === "simular" && (
        <form onSubmit={handleSalvarAgendamento} style={{ display: "grid", gap: 10 }}>
          <label>
            Rota:
            <select value={rotaId} onChange={(e) => setRotaId(e.target.value)}>
              {rotas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome} ({r.distancia_km} km)
                </option>
              ))}
            </select>
          </label>

          <label>
            Plano / Tarifa:
            <select value={planoId} onChange={(e) => setPlanoId(e.target.value)}>
              {planos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} — R$ {Number(p.preco_brl).toFixed(2)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Passageiros / Ocupação:
            <input
              type="number"
              min="1"
              value={ocupacaoPass}
              onChange={(e) => setOcupacaoPass(e.target.value)}
            />
          </label>

          <label>
            Volumes / Entregas:
            <input
              type="number"
              min="0"
              value={volumesQtd}
              onChange={(e) => setVolumesQtd(e.target.value)}
            />
          </label>

          <label>
            Condição de acerto:
            <select value={condicaoPagamento} onChange={(e) => setCondicaoPagamento(e.target.value)}>
              <option value="pix_combinado">PIX combinado</option>
              <option value="pix_semanal_antecipado">PIX semanal antecipado</option>
              <option value="acerto_por_lote_pix">Acerto por lote (PIX)</option>
            </select>
          </label>

          <label>
            Nome do cliente / lojista:
            <input
              type="text"
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              placeholder="Ex.: Mariana Souza / Loja Centro"
            />
          </label>

          <label>
            WhatsApp / telefone:
            <input
              type="text"
              value={clienteContato}
              onChange={(e) => setClienteContato(e.target.value)}
              placeholder="(35) 99999-0000"
            />
          </label>

          <div style={{ padding: 12, border: "1px solid #ccc" }}>
            <strong>Resumo da Simulação:</strong>
            <p>Receita estimada: R$ {simulacao.receitaTotal.toFixed(2)}</p>
            <p>Custo estimado: R$ {simulacao.custoDetalhado.custoTotal.toFixed(2)}</p>
            <p>
              Lucro líquido estimado: R$ {simulacao.lucroLiquidoEstimado.toFixed(2)} ({simulacao.margemRealPct}% |
              mínimo {simulacao.margemMinimaPct}%)
            </p>
            <p>Economia frente ao avulso: {simulacao.economiaClientePct}%</p>
            <p>{simulacao.recomendacao}</p>
          </div>

          <button type="submit">Confirmar e Enviar para Agenda</button>
        </form>
      )}

      {aba === "motorista" && (
        <div>
          <div style={{ padding: 12, border: "1px solid #ccc", marginBottom: 12 }}>
            <strong>Resumo do Dia:</strong>{" "}
            Passageiros ativos: {agendaProcessada.resumoDia.passageirosAtivos} | Volumes:{" "}
            {agendaProcessada.resumoDia.volumesAtivos} | Receita: R${" "}
            {agendaProcessada.resumoDia.receitaPrevistaAtiva.toFixed(2)} | Custo: R${" "}
            {agendaProcessada.resumoDia.custoEstimadoAtivo.toFixed(2)} | Líquido: R${" "}
            {agendaProcessada.resumoDia.ganhoLiquidoPrevisto.toFixed(2)}
          </div>

          {agendaProcessada.itensProcessados.map((item) => (
            <div key={item.id} style={{ padding: 12, border: "1px solid #ddd", marginBottom: 8 }}>
              <div>
                <strong>{item.cliente_nome}</strong> ({item.tipo_servico}) — {item.origem} → {item.destino}
              </div>
              <div>
                Horário ida: {item.horarioEfetivoIda || "--"} | Status: {item.status} | Receita ajustada: R${" "}
                {item.receitaAjustadaBrl.toFixed(2)}
              </div>
              <div>
                Passageiros ativos no item: {item.passageirosContabilizados} | Volumes:{" "}
                {item.volumesContabilizados} | Custo ajustado: R$ {item.custoAjustadoBrl.toFixed(2)}
              </div>
              {item.excecaoAplicada && (
                <div style={{ color: "#9c4221", fontWeight: "bold", marginTop: 4 }}>
                  Exceção hoje: {item.excecaoAplicada.tipo_excecao}
                </div>
              )}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                <button type="button" onClick={() => handleExcecao(item.id, "nao_vai_volta")}>
                  Não vai na volta hoje
                </button>
                <button type="button" onClick={() => handleExcecao(item.id, "nao_vai_ida")}>
                  Não vai na ida hoje
                </button>
                <button type="button" onClick={() => handleExcecao(item.id, "no_show")}>
                  No-show
                </button>
                {item.excecaoAplicada && (
                  <button type="button" onClick={() => handleExcecao(item.id, null)}>
                    Limpar exceção
                  </button>
                )}
                {item.status !== "concluido" ? (
                  <button type="button" onClick={() => handleStatus(item.id, "concluido")}>
                    Concluir
                  </button>
                ) : (
                  <button type="button" onClick={() => handleStatus(item.id, "confirmado")}>
                    Reabrir
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {aba === "campanhas" && (
        <div>
          <form onSubmit={handleAdicionarCampanha} style={{ display: "grid", gap: 8, marginBottom: 16 }}>
            <input
              type="text"
              placeholder="Nome da campanha em Pouso Alegre"
              value={novaCampNome}
              onChange={(e) => setNovaCampNome(e.target.value)}
            />
            <label>
              Gasto (R$):
              <input
                type="number"
                value={novaCampGasto}
                onChange={(e) => setNovaCampGasto(e.target.value)}
              />
            </label>
            <label>
              Cliques:
              <input
                type="number"
                value={novaCampCliques}
                onChange={(e) => setNovaCampCliques(e.target.value)}
              />
            </label>
            <label>
              Contatos:
              <input
                type="number"
                value={novaCampContatos}
                onChange={(e) => setNovaCampContatos(e.target.value)}
              />
            </label>
            <label>
              Fechamentos:
              <input
                type="number"
                value={novaCampFechamentos}
                onChange={(e) => setNovaCampFechamentos(e.target.value)}
              />
            </label>
            <label>
              Receita gerada (R$):
              <input
                type="number"
                value={novaCampReceita}
                onChange={(e) => setNovaCampReceita(e.target.value)}
              />
            </label>
            <button type="submit">Registrar Métrica</button>
          </form>

          {campanhas.map((c) => {
            const m = avaliarCampanhaLocal(c);
            return (
              <div key={c.id} style={{ padding: 12, border: "1px solid #ddd", marginBottom: 8 }}>
                <div>
                  <strong>{c.nome_campanha}</strong> — {c.segmentacao_regiao} ({c.canal || "Local"})
                </div>
                <div style={{ marginTop: 4 }}>
                  Gasto: R$ {Number(c.gasto_anuncio_brl).toFixed(2)} | Cliques: {c.cliques} | Contatos:{" "}
                  {c.contatos} | Fechamentos: {c.fechamentos} | Receita: R${" "}
                  {Number(c.receita_gerada_brl).toFixed(2)}
                </div>
                <div style={{ marginTop: 4, fontWeight: "bold" }}>
                  CPC: R$ {m.cpc.toFixed(2)} | CPL: R$ {m.cpl.toFixed(2)} | CAC: R$ {m.cac.toFixed(2)} |
                  Conversão: {m.taxaConversaoContatoFechamentoPct}% | ROAS: {m.roas}x | Líquido: R${" "}
                  {m.resultadoLiquidoCampanha.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
