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

const ESTILOS = {
  page: {
    minHeight: "100vh",
    background: "#f4f6f8",
    color: "#111827",
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    paddingBottom: 48,
  },
  topbar: {
    background: "#0f172a",
    color: "#ffffff",
    borderBottom: "1px solid #1e293b",
  },
  topbarInner: {
    maxWidth: 1040,
    margin: "0 auto",
    padding: "18px 20px",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    background: "#10b981",
    color: "#052e16",
    fontWeight: 800,
    fontSize: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  cityPill: {
    background: "rgba(16, 185, 129, 0.16)",
    color: "#6ee7b7",
    border: "1px solid rgba(110, 231, 183, 0.35)",
    borderRadius: 999,
    padding: "5px 12px",
    fontSize: 12,
    fontWeight: 600,
  },
  container: {
    maxWidth: 1040,
    margin: "0 auto",
    padding: "20px 20px 0",
  },
  tabsBar: {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    background: "#e5e7eb",
    padding: 6,
    borderRadius: 14,
    marginBottom: 20,
  },
  tabBtn: (ativo) => ({
    flex: "1 1 200px",
    padding: "11px 16px",
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
    transition: "all 0.15s ease",
    background: ativo ? "#ffffff" : "transparent",
    color: ativo ? "#0f172a" : "#4b5563",
    boxShadow: ativo ? "0 2px 8px rgba(15, 23, 42, 0.08)" : "none",
  }),
  grid2: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 18,
    alignItems: "start",
  },
  card: {
    background: "#ffffff",
    borderRadius: 16,
    border: "1px solid #e5e7eb",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)",
    padding: 20,
  },
  cardTitle: {
    margin: "0 0 4px",
    fontSize: 17,
    fontWeight: 700,
    color: "#111827",
  },
  cardSub: {
    margin: "0 0 16px",
    fontSize: 13,
    color: "#6b7280",
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: "#374151",
  },
  control: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 13px",
    borderRadius: 10,
    border: "1px solid #d1d5db",
    background: "#f9fafb",
    color: "#111827",
    fontSize: 14,
    outline: "none",
  },
  metricGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
    marginBottom: 14,
  },
  metricBox: (destaque = false) => ({
    padding: 14,
    borderRadius: 12,
    background: destaque ? "#ecfdf5" : "#f8fafc",
    border: destaque ? "1px solid #6ee7b7" : "1px solid #e2e8f0",
  }),
  metricLabel: {
    fontSize: 12,
    color: "#4b5563",
    marginBottom: 4,
    fontWeight: 600,
  },
  metricValue: (destaque = false) => ({
    fontSize: 19,
    fontWeight: 800,
    color: destaque ? "#047857" : "#0f172a",
  }),
  statusBanner: {
    padding: "12px 14px",
    borderRadius: 12,
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    color: "#166534",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 16,
  },
  primaryBtn: {
    width: "100%",
    padding: "13px 18px",
    borderRadius: 12,
    border: "none",
    background: "#10b981",
    color: "#052e16",
    fontWeight: 800,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 6px 16px rgba(16, 185, 129, 0.25)",
  },
  secondaryBtn: {
    padding: "8px 12px",
    borderRadius: 9,
    border: "1px solid #d1d5db",
    background: "#ffffff",
    color: "#1f2937",
    fontWeight: 600,
    fontSize: 12,
    cursor: "pointer",
  },
  alertBox: {
    padding: "12px 16px",
    borderRadius: 12,
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#1e3a8a",
    fontSize: 14,
    fontWeight: 500,
    marginBottom: 16,
  },
};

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

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const rotaIdValido =
      rotaAtual?.id && uuidRegex.test(String(rotaAtual.id)) ? rotaAtual.id : null;
    const planoIdValido =
      planoAtual?.id && uuidRegex.test(String(planoAtual.id))
        ? planoAtual.id
        : null;
    const motoristaIdValido =
      motoristaAtual?.id && uuidRegex.test(String(motoristaAtual.id))
        ? motoristaAtual.id
        : null;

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
      passageiros_qtd:
        planoAtual?.tipo_servico === "passageiro" ? Number(ocupacaoPass) : 0,
      volumes_qtd:
        planoAtual?.tipo_servico === "entrega" ? Number(volumesQtd) : 0,
      valor_acordado_brl: simulacao.receitaTotal,
      custo_estimado_brl: simulacao.custoDetalhado.custoTotal,
      ganho_liquido_estimado_brl: simulacao.lucroLiquidoEstimado,
      status: "confirmado",
    };

    try {
      const criado = await criarAgendamento(payload);
      setAgendamentos((prev) => [
        { ...payload, id: criado?.id || `local-${Date.now()}` },
        ...prev,
      ]);
      setClienteNome("");
      setClienteContato("");
      setMensagem("Agendamento registrado na agenda.");
      setAba("motorista");
    } catch (err) {
      console.error("Erro ao salvar agendamento:", err);
      const detalhe =
        err?.message || err?.details || err?.hint || JSON.stringify(err);
      setMensagem(`Erro ao salvar: ${detalhe}`);
    }
  }

  async function handleExcecao(agendamentoId, tipoExcecao) {
    if (!tipoExcecao) {
      setExcecoesHoje((prev) =>
        prev.filter((item) => item.agendamento_id !== agendamentoId)
      );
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
      prev.map((item) =>
        item.id === agendamentoId ? { ...item, status: novoStatus } : item
      )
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
    setCampanhas((prev) => [
      { ...nova, id: gravada?.id || `c-${Date.now()}` },
      ...prev,
    ]);
    setNovaCampNome("");
    setMensagem("Métrica de campanha registrada.");
  }

  return (
    <div style={ESTILOS.page}>
      <header style={ESTILOS.topbar}>
        <div style={ESTILOS.topbarInner}>
          <div style={ESTILOS.brandRow}>
            <div style={ESTILOS.brandBadge}>RV</div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: -0.3 }}>
                RotaViva Pouso Alegre
              </div>
              <div style={{ fontSize: 13, color: "#cbd5e1" }}>
                Rotas fixas agendadas e entregas programadas com PIX combinado
              </div>
            </div>
          </div>
          <div style={ESTILOS.cityPill}>Pouso Alegre • MG</div>
        </div>
      </header>

      <main style={ESTILOS.container}>
        {mensagem && <div style={ESTILOS.alertBox}>{mensagem}</div>}

        <nav style={ESTILOS.tabsBar} aria-label="Navegação principal">
          <button
            type="button"
            style={ESTILOS.tabBtn(aba === "simular")}
            onClick={() => setAba("simular")}
          >
            1. Simular & Agendar
          </button>
          <button
            type="button"
            style={ESTILOS.tabBtn(aba === "motorista")}
            onClick={() => setAba("motorista")}
          >
            2. Painel do Motorista
          </button>
          <button
            type="button"
            style={ESTILOS.tabBtn(aba === "campanhas")}
            onClick={() => setAba("campanhas")}
          >
            3. Campanhas Pouso Alegre
          </button>
        </nav>

        {aba === "simular" && (
          <form onSubmit={handleSalvarAgendamento} style={ESTILOS.grid2}>
            <section style={ESTILOS.card}>
              <h2 style={ESTILOS.cardTitle}>Configurar Rota e Cliente</h2>
              <p style={ESTILOS.cardSub}>
                Defina o trajeto, plano recorrente ou entrega e dados de contato.
              </p>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-rota">
                  Rota
                </label>
                <select
                  id="rv-rota"
                  style={ESTILOS.control}
                  value={rotaId}
                  onChange={(e) => setRotaId(e.target.value)}
                >
                  {rotas.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nome} ({r.distancia_km} km)
                    </option>
                  ))}
                </select>
              </div>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-plano">
                  Plano / Tarifa
                </label>
                <select
                  id="rv-plano"
                  style={ESTILOS.control}
                  value={planoId}
                  onChange={(e) => setPlanoId(e.target.value)}
                >
                  {planos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} — R$ {Number(p.preco_brl).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div style={ESTILOS.metricGrid}>
                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-pass">
                    Passageiros / Ocupação
                  </label>
                  <input
                    id="rv-pass"
                    type="number"
                    min="1"
                    style={ESTILOS.control}
                    value={ocupacaoPass}
                    onChange={(e) => setOcupacaoPass(e.target.value)}
                  />
                </div>

                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-vol">
                    Volumes / Entregas
                  </label>
                  <input
                    id="rv-vol"
                    type="number"
                    min="0"
                    style={ESTILOS.control}
                    value={volumesQtd}
                    onChange={(e) => setVolumesQtd(e.target.value)}
                  />
                </div>
              </div>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-pgto">
                  Condição de acerto
                </label>
                <select
                  id="rv-pgto"
                  style={ESTILOS.control}
                  value={condicaoPagamento}
                  onChange={(e) => setCondicaoPagamento(e.target.value)}
                >
                  <option value="pix_combinado">PIX combinado</option>
                  <option value="pix_semanal_antecipado">
                    PIX semanal antecipado
                  </option>
                  <option value="acerto_por_lote_pix">
                    Acerto por lote (PIX)
                  </option>
                </select>
              </div>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-cliente">
                  Nome do cliente / lojista
                </label>
                <input
                  id="rv-cliente"
                  type="text"
                  style={ESTILOS.control}
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  placeholder="Ex.: Mariana Souza / Loja Centro"
                />
              </div>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-contato">
                  WhatsApp / telefone
                </label>
                <input
                  id="rv-contato"
                  type="text"
                  style={ESTILOS.control}
                  value={clienteContato}
                  onChange={(e) => setClienteContato(e.target.value)}
                  placeholder="(35) 99999-0000"
                />
              </div>
            </section>

            <section style={ESTILOS.card}>
              <h2 style={ESTILOS.cardTitle}>Resumo da Simulação</h2>
              <p style={ESTILOS.cardSub}>
                Estimativa financeira e economia frente à corrida avulsa.
              </p>

              <div style={ESTILOS.metricGrid}>
                <div style={ESTILOS.metricBox(false)}>
                  <div style={ESTILOS.metricLabel}>Receita estimada</div>
                  <div style={ESTILOS.metricValue(false)}>
                    R$ {simulacao.receitaTotal.toFixed(2)}
                  </div>
                </div>

                <div style={ESTILOS.metricBox(false)}>
                  <div style={ESTILOS.metricLabel}>Custo estimado</div>
                  <div style={ESTILOS.metricValue(false)}>
                    R$ {simulacao.custoDetalhado.custoTotal.toFixed(2)}
                  </div>
                </div>

                <div style={ESTILOS.metricBox(true)}>
                  <div style={ESTILOS.metricLabel}>Lucro líquido estimado</div>
                  <div style={ESTILOS.metricValue(true)}>
                    R$ {simulacao.lucroLiquidoEstimado.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 12, color: "#065f46", marginTop: 2 }}>
                    {simulacao.margemRealPct}% (mínimo {simulacao.margemMinimaPct}%)
                  </div>
                </div>

                <div style={ESTILOS.metricBox(true)}>
                  <div style={ESTILOS.metricLabel}>Economia frente ao avulso</div>
                  <div style={ESTILOS.metricValue(true)}>
                    {simulacao.economiaClientePct}%
                  </div>
                  <div style={{ fontSize: 12, color: "#065f46", marginTop: 2 }}>
                    Vantagem na rota fixa
                  </div>
                </div>
              </div>

              <div style={ESTILOS.statusBanner}>{simulacao.recomendacao}</div>

              <button type="submit" style={ESTILOS.primaryBtn}>
                Confirmar e Enviar para Agenda
              </button>
            </section>
          </form>
        )}

        {aba === "motorista" && (
          <div>
            <section style={{ ...ESTILOS.card, marginBottom: 16 }}>
              <h2 style={ESTILOS.cardTitle}>Resumo do Dia</h2>
              <p style={ESTILOS.cardSub}>
                Operação ativa consolidada após exceções diárias.
              </p>
              <div style={ESTILOS.metricGrid}>
                <div style={ESTILOS.metricBox(false)}>
                  <div style={ESTILOS.metricLabel}>Passageiros ativos</div>
                  <div style={ESTILOS.metricValue(false)}>
                    {agendaProcessada.resumoDia.passageirosAtivos}
                  </div>
                </div>
                <div style={ESTILOS.metricBox(false)}>
                  <div style={ESTILOS.metricLabel}>Volumes ativos</div>
                  <div style={ESTILOS.metricValue(false)}>
                    {agendaProcessada.resumoDia.volumesAtivos}
                  </div>
                </div>
                <div style={ESTILOS.metricBox(false)}>
                  <div style={ESTILOS.metricLabel}>Receita / Custo</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                    R$ {agendaProcessada.resumoDia.receitaPrevistaAtiva.toFixed(2)}{" "}
                    / R${" "}
                    {agendaProcessada.resumoDia.custoEstimadoAtivo.toFixed(2)}
                  </div>
                </div>
                <div style={ESTILOS.metricBox(true)}>
                  <div style={ESTILOS.metricLabel}>Líquido previsto</div>
                  <div style={ESTILOS.metricValue(true)}>
                    R${" "}
                    {agendaProcessada.resumoDia.ganhoLiquidoPrevisto.toFixed(2)}
                  </div>
                </div>
              </div>
            </section>

            {agendaProcessada.itensProcessados.map((item) => (
              <div
                key={item.id}
                style={{ ...ESTILOS.card, marginBottom: 12, padding: 16 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 15 }}>{item.cliente_nome}</strong>{" "}
                    <span style={{ color: "#6b7280", fontSize: 13 }}>
                      ({item.tipo_servico}) — {item.origem} → {item.destino}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background:
                        item.status === "concluido" ? "#dcfce7" : "#e0f2fe",
                      color:
                        item.status === "concluido" ? "#166534" : "#075985",
                    }}
                  >
                    {item.status}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: "#374151", marginTop: 6 }}>
                  Horário ida: {item.horarioEfetivoIda || "--"} | Receita
                  ajustada: R$ {item.receitaAjustadaBrl.toFixed(2)} | Custo
                  ajustado: R$ {item.custoAjustadoBrl.toFixed(2)}
                </div>
                <div style={{ fontSize: 13, color: "#4b5563", marginTop: 4 }}>
                  Passageiros ativos: {item.passageirosContabilizados} | Volumes:{" "}
                  {item.volumesContabilizados}
                </div>

                {item.excecaoAplicada && (
                  <div
                    style={{
                      color: "#9a3412",
                      background: "#ffedd5",
                      padding: "6px 10px",
                      borderRadius: 8,
                      fontWeight: 700,
                      fontSize: 12,
                      marginTop: 8,
                      display: "inline-block",
                    }}
                  >
                    Exceção hoje: {item.excecaoAplicada.tipo_excecao}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    marginTop: 12,
                  }}
                >
                  <button
                    type="button"
                    style={ESTILOS.secondaryBtn}
                    onClick={() => handleExcecao(item.id, "nao_vai_volta")}
                  >
                    Não vai na volta hoje
                  </button>
                  <button
                    type="button"
                    style={ESTILOS.secondaryBtn}
                    onClick={() => handleExcecao(item.id, "nao_vai_ida")}
                  >
                    Não vai na ida hoje
                  </button>
                  <button
                    type="button"
                    style={ESTILOS.secondaryBtn}
                    onClick={() => handleExcecao(item.id, "no_show")}
                  >
                    No-show
                  </button>
                  {item.excecaoAplicada && (
                    <button
                      type="button"
                      style={ESTILOS.secondaryBtn}
                      onClick={() => handleExcecao(item.id, null)}
                    >
                      Limpar exceção
                    </button>
                  )}
                  {item.status !== "concluido" ? (
                    <button
                      type="button"
                      style={{
                        ...ESTILOS.secondaryBtn,
                        background: "#0f172a",
                        color: "#ffffff",
                        borderColor: "#0f172a",
                      }}
                      onClick={() => handleStatus(item.id, "concluido")}
                    >
                      Concluir
                    </button>
                  ) : (
                    <button
                      type="button"
                      style={ESTILOS.secondaryBtn}
                      onClick={() => handleStatus(item.id, "confirmado")}
                    >
                      Reabrir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {aba === "campanhas" && (
          <div style={ESTILOS.grid2}>
            <form onSubmit={handleAdicionarCampanha} style={ESTILOS.card}>
              <h2 style={ESTILOS.cardTitle}>Registrar Métrica de Campanha</h2>
              <p style={ESTILOS.cardSub}>
                Acompanhe custo, cliques, contatos, fechamentos e ROAS local.
              </p>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-camp-nome">
                  Nome da campanha
                </label>
                <input
                  id="rv-camp-nome"
                  type="text"
                  style={ESTILOS.control}
                  placeholder="Nome da campanha em Pouso Alegre"
                  value={novaCampNome}
                  onChange={(e) => setNovaCampNome(e.target.value)}
                />
              </div>

              <div style={ESTILOS.metricGrid}>
                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-camp-gasto">
                    Gasto (R$)
                  </label>
                  <input
                    id="rv-camp-gasto"
                    type="number"
                    style={ESTILOS.control}
                    value={novaCampGasto}
                    onChange={(e) => setNovaCampGasto(e.target.value)}
                  />
                </div>
                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-camp-cliques">
                    Cliques
                  </label>
                  <input
                    id="rv-camp-cliques"
                    type="number"
                    style={ESTILOS.control}
                    value={novaCampCliques}
                    onChange={(e) => setNovaCampCliques(e.target.value)}
                  />
                </div>
                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-camp-contatos">
                    Contatos
                  </label>
                  <input
                    id="rv-camp-contatos"
                    type="number"
                    style={ESTILOS.control}
                    value={novaCampContatos}
                    onChange={(e) => setNovaCampContatos(e.target.value)}
                  />
                </div>
                <div style={ESTILOS.fieldGroup}>
                  <label style={ESTILOS.label} htmlFor="rv-camp-fech">
                    Fechamentos
                  </label>
                  <input
                    id="rv-camp-fech"
                    type="number"
                    style={ESTILOS.control}
                    value={novaCampFechamentos}
                    onChange={(e) => setNovaCampFechamentos(e.target.value)}
                  />
                </div>
              </div>

              <div style={ESTILOS.fieldGroup}>
                <label style={ESTILOS.label} htmlFor="rv-camp-rec">
                  Receita gerada (R$)
                </label>
                <input
                  id="rv-camp-rec"
                  type="number"
                  style={ESTILOS.control}
                  value={novaCampReceita}
                  onChange={(e) => setNovaCampReceita(e.target.value)}
                />
              </div>

              <button type="submit" style={ESTILOS.primaryBtn}>
                Registrar Métrica
              </button>
            </form>

            <div>
              {campanhas.map((c) => {
                const m = avaliarCampanhaLocal(c);
                return (
                  <div
                    key={c.id}
                    style={{ ...ESTILOS.card, marginBottom: 12, padding: 16 }}
                  >
                    <strong style={{ fontSize: 15 }}>{c.nome_campanha}</strong>
                    <div style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>
                      {c.segmentacao_regiao} ({c.canal || "Local"})
                    </div>
                    <div style={{ fontSize: 13, color: "#374151", marginTop: 8 }}>
                      Gasto: R$ {Number(c.gasto_anuncio_brl).toFixed(2)} |
                      Cliques: {c.cliques} | Contatos: {c.contatos} |
                      Fechamentos: {c.fechamentos} | Receita: R${" "}
                      {Number(c.receita_gerada_brl).toFixed(2)}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        paddingTop: 8,
                        borderTop: "1px solid #e5e7eb",
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#047857",
                      }}
                    >
                      CPC: R$ {m.cpc.toFixed(2)} | CPL: R$ {m.cpl.toFixed(2)} |
                      CAC: R$ {m.cac.toFixed(2)} | Conversão:{" "}
                      {m.taxaConversaoContatoFechamentoPct}% | ROAS: {m.roas}x |
                      Líquido: R$ {m.resultadoLiquidoCampanha.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
