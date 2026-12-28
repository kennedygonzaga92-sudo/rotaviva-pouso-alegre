import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  avaliarCampanhaLocal,
  buscarRotaRuaOSRM,
  calcularAgendaComExcecoes,
  calcularSplitUberWallet,
  gerarLinkGoogleMaps,
  gerarPayloadPixCopiaCola,
  gerarPinEmbarque,
  obterCorredorMapa,
  simularViabilidadeRota,
} from "../lib/motorRotaViva";
import {
  atualizarStatusAgendamento,
  criarAgendamento,
  listarAgendamentos,
  listarMetricasCampanha,
  listarMotoristasAtivos,
  listarPlanosTarifas,
  listarRotasBase,
  listarTransacoesWallet,
  obterCarteiraMotorista,
  registrarExcecaoDiaria,
  registrarMetricaCampanha,
  registrarSaquePixWallet,
  registrarTransacaoWallet,
} from "../lib/servicosSupabase";

const ROTAS_FALLBACK = [
  {
    id: "rota-1",
    nome: "Sao Cristovao -> Distrito Industrial",
    origem_padrao: "Bairro Sao Cristovao, Pouso Alegre - MG",
    destino_padrao: "Distrito Industrial, Pouso Alegre - MG",
    distancia_km: 11.5,
    desvio_padrao_km: 2.0,
    duracao_min: 30,
    horario_ida: "07:00:00",
    horario_volta: "17:15:00",
    capacidade_passageiros: 4,
    capacidade_volumes: 4,
  },
  {
    id: "rota-2",
    nome: "Fatima -> Centro / Polos de Servico",
    origem_padrao: "Bairro Fatima, Pouso Alegre - MG",
    destino_padrao: "Centro, Pouso Alegre - MG",
    distancia_km: 6.5,
    desvio_padrao_km: 1.5,
    duracao_min: 20,
    horario_ida: "07:30:00",
    horario_volta: "18:00:00",
    capacidade_passageiros: 4,
    capacidade_volumes: 5,
  },
  {
    id: "rota-3",
    nome: "Coletas & Entregas Comerciais Pouso Alegre",
    origem_padrao: "Centro / Comercio Local, Pouso Alegre - MG",
    destino_padrao: "Bairros Residenciais e Comerciais, Pouso Alegre - MG",
    distancia_km: 8.0,
    desvio_padrao_km: 2.5,
    duracao_min: 35,
    horario_ida: "09:30:00",
    horario_volta: "15:30:00",
    capacidade_passageiros: 2,
    capacidade_volumes: 10,
  },
];

const PLANOS_FALLBACK = [
  {
    id: "plano-1",
    codigo: "PASS_SEM_5D",
    nome: "Rota Fixa Semanal (Seg a Sex - Ida e Volta)",
    tipo_servico: "passageiro",
    modalidade: "recorrente_semanal",
    preco_brl: 95.0,
    referencia_corrida_avulsa_brl: 140.0,
    margem_minima_pct: 25.0,
  },
  {
    id: "plano-2",
    codigo: "PASS_COMB_DIA",
    nome: "Rota Combinada Avulsa (Trecho/Dia)",
    tipo_servico: "passageiro",
    modalidade: "combinada_avulsa",
    preco_brl: 22.0,
    referencia_corrida_avulsa_brl: 31.0,
    margem_minima_pct: 25.0,
  },
  {
    id: "plano-3",
    codigo: "ENT_LOJ_PAC",
    nome: "Pacote Lojista Agendado (10 Entregas)",
    tipo_servico: "entrega",
    modalidade: "lojista_pacote",
    preco_brl: 150.0,
    referencia_corrida_avulsa_brl: 215.0,
    margem_minima_pct: 30.0,
  },
  {
    id: "plano-4",
    codigo: "ENT_COMB_AV",
    nome: "Entrega Programada Combinada",
    tipo_servico: "entrega",
    modalidade: "combinada_avulsa",
    preco_brl: 18.0,
    referencia_corrida_avulsa_brl: 26.0,
    margem_minima_pct: 28.0,
  },
];

const MOTORISTA_FALLBACK = {
  id: "mot-1",
  nome: "Operacao RotaViva PA",
  consumo_km_litro: 12.0,
  preco_combustivel_brl: 6.1,
  custo_manutencao_km_brl: 0.45,
  custo_tempo_hora_brl: 22.0,
  capacidade_passageiros: 4,
  capacidade_volumes: 6,
};

const AGENDAMENTOS_DEMO = [
  {
    id: "ag-demo-1",
    cliente_nome: "Mariana Souza",
    cliente_contato: "(35) 99812-4410",
    tipo_servico: "passageiro",
    origem: "Bairro Sao Cristovao, Pouso Alegre - MG",
    destino: "Distrito Industrial, Pouso Alegre - MG",
    horario_ida: "07:00:00",
    passageiros_qtd: 2,
    volumes_qtd: 0,
    valor_acordado_brl: 190.0,
    custo_estimado_brl: 23.94,
    status: "confirmado",
    pin_embarque: "4829",
    status_pagamento: "pago_carteira",
    avaliacao_cliente: 5.0,
  },
  {
    id: "ag-demo-2",
    cliente_nome: "Farmacia Vida Centro (Lote)",
    cliente_contato: "(35) 99741-2209",
    tipo_servico: "entrega",
    origem: "Centro / Comercio Local, Pouso Alegre - MG",
    destino: "Jardim Guanabara / Santa Edwiges, Pouso Alegre - MG",
    horario_ida: "10:15:00",
    passageiros_qtd: 0,
    volumes_qtd: 4,
    valor_acordado_brl: 72.0,
    custo_estimado_brl: 19.38,
    status: "em_rota",
    pin_embarque: "7315",
    status_pagamento: "pix_gerado",
    avaliacao_cliente: 4.9,
  },
];

const TRANSACOES_DEMO = [
  {
    id: "tx-1",
    tipo: "credito_corrida",
    descricao: "Rota Fixa Semanal • Mariana Souza (2 vagas)",
    valor_bruto_brl: 190.0,
    taxa_brl: 15.2,
    valor_liquido_brl: 174.8,
    status: "concluido",
    criado_em: "2026-12-13T07:35:00-03:00",
  },
  {
    id: "tx-2",
    tipo: "credito_corrida",
    descricao: "Pacote Lojista • Otica Pouso Alegre",
    valor_bruto_brl: 150.0,
    taxa_brl: 12.0,
    valor_liquido_brl: 138.0,
    status: "concluido",
    criado_em: "2026-12-13T11:20:00-03:00",
  },
  {
    id: "tx-3",
    tipo: "bonus_meta",
    descricao: "Bonus Pontualidade Corredor Distrito Industrial",
    valor_bruto_brl: 25.0,
    taxa_brl: 0.0,
    valor_liquido_brl: 25.0,
    status: "concluido",
    criado_em: "2026-12-12T18:10:00-03:00",
  },
  {
    id: "tx-4",
    tipo: "saque_pix",
    descricao: "Transferencia Instantanea PIX (Chave Telefone)",
    valor_bruto_brl: -120.0,
    taxa_brl: 0.0,
    valor_liquido_brl: -120.0,
    status: "concluido",
    criado_em: "2026-12-11T19:45:00-03:00",
  },
];

const CAMPANHAS_DEMO = [
  {
    id: "camp-demo-1",
    nome_campanha: "Rota Fixa Distrito Industrial - PA",
    canal: "Meta Ads / WhatsApp Local",
    segmentacao_regiao: "Pouso Alegre, MG (Raio 10 km)",
    gasto_anuncio_brl: 90.0,
    cliques: 145,
    contatos: 24,
    fechamentos: 5,
    receita_gerada_brl: 475.0,
  },
];

function brl(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function MapaRealPousoAlegre({
  corredor,
  statusCorrida = "planejada",
  tarifaRotaViva = 22,
  corridaAtiva = null,
  modoVisualizacao = "motorista",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [pontosRota, setPontosRota] = useState(corredor.waypointsFallback);
  const [progressoCarro, setProgressoCarro] = useState(0.35);

  useEffect(() => {
    let ativo = true;
    setPontosRota(corredor.waypointsFallback);
    buscarRotaRuaOSRM(corredor).then((coords) => {
      if (ativo && Array.isArray(coords) && coords.length > 1) {
        setPontosRota(coords);
      }
    });
    return () => {
      ativo = false;
    };
  }, [corredor]);

  useEffect(() => {
    if (statusCorrida !== "em_rota") {
      setProgressoCarro(0.25);
      return;
    }
    const timer = setInterval(() => {
      setProgressoCarro((prev) => (prev >= 0.96 ? 0.1 : Number((prev + 0.06).toFixed(2))));
    }, 1100);
    return () => clearInterval(timer);
  }, [statusCorrida]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [corredor.origemCoord.lat, corredor.origemCoord.lng],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);

      layerGroupRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    group.clearLayers();

    const polyline = L.polyline(pontosRota, {
      color: "#059669",
      weight: 5,
      opacity: 0.9,
    }).addTo(group);

    L.circleMarker([corredor.origemCoord.lat, corredor.origemCoord.lng], {
      radius: 8,
      color: "#ffffff",
      weight: 2,
      fillColor: "#10b981",
      fillOpacity: 1,
    })
      .bindPopup(`<b>Origem:</b> ${corredor.origemCoord.bairro}`)
      .addTo(group);

    L.circleMarker([corredor.destinoCoord.lat, corredor.destinoCoord.lng], {
      radius: 8,
      color: "#ffffff",
      weight: 2,
      fillColor: "#0f172a",
      fillOpacity: 1,
    })
      .bindPopup(`<b>Destino:</b> ${corredor.destinoCoord.bairro}`)
      .addTo(group);

    const idxCarro = Math.min(
      pontosRota.length - 1,
      Math.max(0, Math.floor(progressoCarro * (pontosRota.length - 1)))
    );
    const coordCarro = pontosRota[idxCarro] || [
      corredor.origemCoord.lat,
      corredor.origemCoord.lng,
    ];

    const iconeCarro = L.divIcon({
      className: "rotaviva-car-pin",
      html: `<div style="background:#0f172a;color:#34d399;border:2px solid #10b981;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,0.28);">RV • ${
        statusCorrida === "em_rota" ? "EM ROTA" : "BASE"
      }</div>`,
      iconSize: [74, 24],
      iconAnchor: [37, 12],
    });

    L.marker(coordCarro, { icon: iconeCarro })
      .bindPopup(
        corridaAtiva
          ? `<b>${corridaAtiva.cliente_nome}</b><br/>PIN: ${corridaAtiva.pin_embarque}`
          : "<b>Veiculo RotaViva PA</b>"
      )
      .addTo(group);

    if (polyline.getBounds().isValid()) {
      map.fitBounds(polyline.getBounds(), { padding: [28, 28] });
    }
  }, [corredor, pontosRota, progressoCarro, statusCorrida, corridaAtiva]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const economiaPct =
    corredor.precoUber99Estimado > 0
      ? Math.max(
          0,
          Math.round(((corredor.precoUber99Estimado - tarifaRotaViva) / corredor.precoUber99Estimado) * 100)
        )
      : 0;

  const gmapsUrl = gerarLinkGoogleMaps(corredor.origemCoord, corredor.destinoCoord);

  return (
    <div style={S.mapCard}>
      <div style={S.mapHeader}>
        <div>
          <span style={S.mapEyebrow}>
            MAPA REAL • POUSO ALEGRE, MG ({modoVisualizacao === "passageiro" ? "VISAO PASSAGEIRO" : "VISAO MOTORISTA"})
          </span>
          <h3 style={S.mapTitle}>{corredor.label}</h3>
        </div>
        <div style={S.mapBadges}>
          <span style={S.badgeDark}>
            {corredor.distanciaKm} km • ~{corredor.tempoMin} min
          </span>
          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={S.gmapsBtn}
          >
            Abrir no Google Maps ↗
          </a>
        </div>
      </div>

      <div ref={mapContainerRef} style={S.leafletBox} />

      {corridaAtiva && (
        <div style={S.liveTripStrip}>
          <div>
            <strong>Passageiro/Cliente:</strong> {corridaAtiva.cliente_nome} •{" "}
            <strong>PIN Embarque:</strong>{" "}
            <span style={S.pinInline}>{corridaAtiva.pin_embarque}</span>
          </div>
          <div style={{ fontSize: 12, color: "#047857", fontWeight: 700 }}>
            {statusCorrida === "em_rota"
              ? `Veiculo em deslocamento (${Math.round(progressoCarro * 100)}% do trajeto)`
              : "Aguardando validacao do PIN para iniciar"}
          </div>
        </div>
      )}

      <div style={S.compareBar}>
        <div style={S.compareCol}>
          <span style={S.compareLabel}>Estimativa UberX / 99Pop</span>
          <strong style={S.compareStrike}>{brl(corredor.precoUber99Estimado)}</strong>
        </div>
        <div style={S.compareDivider} />
        <div style={S.compareCol}>
          <span style={S.compareLabel}>Tarifa Travada RotaViva</span>
          <strong style={S.compareGood}>{brl(tarifaRotaViva)}</strong>
        </div>
        <div style={S.compareBadgeBox}>
          <span style={S.comparePill}>
            {economiaPct > 0 ? `Economia de ${economiaPct}%` : "Preco fixo sem dinamica"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function RotaVivaPousoAlegre({ solicitacaoExterna }) {
  const [abaAtiva, setAbaAtiva] = useState("simular");
  const [modoVisualizacao, setModoVisualizacao] = useState("motorista");
  const [rotas, setRotas] = useState(ROTAS_FALLBACK);
  const [planos, setPlanos] = useState(PLANOS_FALLBACK);
  const [motorista, setMotorista] = useState(MOTORISTA_FALLBACK);
  const [agendamentos, setAgendamentos] = useState(AGENDAMENTOS_DEMO);
  const [excecoesHoje, setExcecoesHoje] = useState([]);
  const [campanhas, setCampanhas] = useState(CAMPANHAS_DEMO);
  const [corridaSelecionadaId, setCorridaSelecionadaId] = useState(AGENDAMENTOS_DEMO[1].id);

  const [carteira, setCarteira] = useState({
    id: "wallet-local",
    titular_nome: "Operacao RotaViva Pouso Alegre",
    chave_pix: "(35) 99999-0000",
    tipo_chave_pix: "telefone",
    saldo_disponivel_brl: 312.8,
    saldo_a_liberar_brl: 72.0,
    meta_diaria_brl: 250.0,
  });
  const [transacoes, setTransacoes] = useState(TRANSACOES_DEMO);
  const [valorSaqueInput, setValorSaqueInput] = useState("150");
  const [chavePixInput, setChavePixInput] = useState("(35) 99999-0000");
  const [reciboSelecionado, setReciboSelecionado] = useState(null);
  const [pixCheckoutModal, setPixCheckoutModal] = useState(null);
  const [pinValidacaoInputs, setPinValidacaoInputs] = useState({});

  const [rotaId, setRotaId] = useState(ROTAS_FALLBACK[0].id);
  const [planoId, setPlanoId] = useState(PLANOS_FALLBACK[0].id);
  const [ocupacaoPassageiros, setOcupacaoPassageiros] = useState(1);
  const [volumesAgendados, setVolumesAgendados] = useState(1);
  const [condicaoPagamento, setCondicaoPagamento] = useState("pix_combinado");
  const [clienteNome, setClienteNome] = useState("");
  const [clienteContato, setClienteContato] = useState("");
  const [feedback, setFeedback] = useState("");
  const [salvando, setSalvando] = useState(false);

  const [nomeCampanha, setNomeCampanha] = useState("");
  const [gastoCampanha, setGastoCampanha] = useState("50");
  const [cliquesCampanha, setCliquesCampanha] = useState("80");
  const [contatosCampanha, setContatosCampanha] = useState("12");
  const [fechamentosCampanha, setFechamentosCampanha] = useState("2");
  const [receitaCampanha, setReceitaCampanha] = useState("190");
  const [perguntaIa, setPerguntaIa] = useState("");
  const [enviandoIa, setEnviandoIa] = useState(false);
  const [mensagensIa, setMensagensIa] = useState([
    {
      id: "ia-welcome",
      autor: "ia",
      origem: "Copiloto RotaViva PA",
      texto: "Ola! Sou a IA do RotaViva Pouso Alegre. Posso ajudar voce (motorista ou passageiro) com tarifas vs. Uber/99, lucro na carteira, PIN de embarque, excecoes de rota ou mensagens prontas de WhatsApp.",
    },
  ]);

  useEffect(() => {
    async function carregarDados() {
      try {
        const [rDb, pDb, mDb, aDb, cDb, wDb, txDb] = await Promise.all([
          listarRotasBase(),
          listarPlanosTarifas(),
          listarMotoristasAtivos(),
          listarAgendamentos(),
          listarMetricasCampanha(),
          obterCarteiraMotorista(),
          listarTransacoesWallet(),
        ]);
        if (rDb.length > 0) {
          setRotas(rDb);
          setRotaId(rDb[0].id);
        }
        if (pDb.length > 0) {
          setPlanos(pDb);
          setPlanoId(pDb[0].id);
        }
        if (mDb.length > 0) setMotorista(mDb[0]);
        if (aDb.length > 0) {
          setAgendamentos(aDb);
          setCorridaSelecionadaId(aDb[0].id);
        }
        if (cDb.length > 0) setCampanhas(cDb);
        if (wDb) {
          setCarteira(wDb);
          if (wDb.chave_pix) setChavePixInput(wDb.chave_pix);
        }
        if (txDb.length > 0) setTransacoes(txDb);
      } catch {
        // Fallback local ativo
      }
    }
    carregarDados();
  }, []);

  const rotaSelecionada = useMemo(
    () => rotas.find((r) => r.id === rotaId) || rotas[0],
    [rotas, rotaId]
  );

  const planoSelecionado = useMemo(
    () => planos.find((p) => p.id === planoId) || planos[0],
    [planos, planoId]
  );

  const corredorMapaAtivo = useMemo(() => {
    const base = obterCorredorMapa(rotaSelecionada?.nome || "");
    if (solicitacaoExterna?.origem && solicitacaoExterna?.destino) {
      const corredorTexto = obterCorredorMapa(`${solicitacaoExterna.origem} ${solicitacaoExterna.destino}`);
      const o = solicitacaoExterna.origemCoord;
      const d = solicitacaoExterna.destinoCoord;
      if (o?.lat != null && o?.lng != null && d?.lat != null && d?.lng != null) {
        const pontos = [
          [Number(o.lat), Number(o.lng)],
          [(Number(o.lat) + Number(d.lat)) / 2, (Number(o.lng) + Number(d.lng)) / 2],
          [Number(d.lat), Number(d.lng)],
        ];
        return {
          ...(corredorTexto || base || {}),
          id: "dinamico-externo",
          nome: `${solicitacaoExterna.origem} -> ${solicitacaoExterna.destino}`,
          origem: solicitacaoExterna.origem,
          destino: solicitacaoExterna.destino,
          distanciaKm: solicitacaoExterna.distanciaKm ?? corredorTexto?.distanciaKm ?? base?.distanciaKm,
          tempoEstimadoMin: solicitacaoExterna.tempoEstimadoMin ?? corredorTexto?.tempoEstimadoMin ?? base?.tempoEstimadoMin,
          pontos,
          coords: pontos,
        };
      }
      if (corredorTexto) return corredorTexto;
    }
    return base;
  }, [rotaSelecionada, solicitacaoExterna]);

  const simulacao = useMemo(
    () =>
      simularViabilidadeRota({
        rota: rotaSelecionada,
        plano: planoSelecionado,
        motorista,
        ocupacaoPassageiros,
        volumesAgendados,
      }),
    [rotaSelecionada, planoSelecionado, motorista, ocupacaoPassageiros, volumesAgendados]
  );

  const agendaConsolidada = useMemo(
    () => calcularAgendaComExcecoes(agendamentos, excecoesHoje),
    [agendamentos, excecoesHoje]
  );

  const corridaAtivaMapa = useMemo(
    () =>
      agendaConsolidada.itensProcessados.find((i) => i.id === corridaSelecionadaId) ||
      agendaConsolidada.itensProcessados[0] ||
      null,
    [agendaConsolidada.itensProcessados, corridaSelecionadaId]
  );

  const corredorCorridaAtiva = useMemo(() => {
    if (!corridaAtivaMapa) return corredorMapaAtivo;
    return obterCorredorMapa(`${corridaAtivaMapa.origem} ${corridaAtivaMapa.destino}`);
  }, [corridaAtivaMapa, corredorMapaAtivo]);

  const ganhosHojeWallet = useMemo(() => {
    const somaConcluidos = transacoes
      .filter((t) => Number(t.valor_liquido_brl) > 0)
      .reduce((acc, item) => acc + Number(item.valor_liquido_brl || 0), 0);
    return Number(somaConcluidos.toFixed(2));
  }, [transacoes]);

  const progressoMetaPct = useMemo(() => {
    const meta = Math.max(1, Number(carteira.meta_diaria_brl || 250));
    return Math.min(100, Math.round((ganhosHojeWallet / meta) * 100));
  }, [ganhosHojeWallet, carteira.meta_diaria_brl]);

  async function handleConfirmarAgendamento(e) {
    e.preventDefault();
    setSalvando(true);
    setFeedback("");
    try {
      const pin = gerarPinEmbarque();
      const txid = `RVPA${Date.now().toString().slice(-8)}`;
      const split = calcularSplitUberWallet(simulacao.receitaTotal, simulacao.custoDetalhado.custoTotal, 8);

      const payload = {
        rota_id: String(rotaSelecionada.id).startsWith("rota-") ? null : rotaSelecionada.id,
        plano_id: String(planoSelecionado.id).startsWith("plano-") ? null : planoSelecionado.id,
        motorista_id: String(motorista.id).startsWith("mot-") ? null : motorista.id,
        cliente_nome: clienteNome.trim() || "Cliente RotaViva PA",
        cliente_contato: clienteContato.trim() || "(35) 99999-0000",
        tipo_servico: planoSelecionado.tipo_servico,
        formato_acerto:
          planoSelecionado.modalidade === "recorrente_semanal" ||
          planoSelecionado.modalidade === "lojista_pacote"
            ? "plano_recorrente"
            : "viagem_combinada",
        condicao_pagamento: condicaoPagamento,
        origem: rotaSelecionada.origem_padrao,
        destino: rotaSelecionada.destino_padrao,
        horario_ida: rotaSelecionada.horario_ida || "07:00:00",
        horario_volta: rotaSelecionada.horario_volta || "17:30:00",
        passageiros_qtd: Number(ocupacaoPassageiros),
        volumes_qtd: Number(volumesAgendados),
        valor_acordado_brl: simulacao.receitaTotal,
        custo_estimado_brl: simulacao.custoDetalhado.custoTotal,
        ganho_liquido_estimado_brl: simulacao.lucroLiquidoEstimado,
        status: "confirmado",
        pin_embarque: pin,
        status_pagamento: "pix_gerado",
        taxa_plataforma_brl: split.taxaPlataformaBrl,
        repasse_motorista_brl: split.repasseCarteiraBrl,
        txid_pix: txid,
      };

      const novo = await criarAgendamento(payload);
      const itemCompleto = { ...payload, ...novo, pin_embarque: pin, status_pagamento: "pix_gerado" };
      setAgendamentos((prev) => [itemCompleto, ...prev]);
      setCorridaSelecionadaId(itemCompleto.id);

      setCarteira((prev) => ({
        ...prev,
        saldo_a_liberar_brl: Number((Number(prev.saldo_a_liberar_brl || 0) + split.repasseCarteiraBrl).toFixed(2)),
      }));

      setPixCheckoutModal({
        agendamentoId: itemCompleto.id,
        clienteNome: itemCompleto.cliente_nome,
        valorBrl: itemCompleto.valor_acordado_brl,
        repasseMotoristaBrl: split.repasseCarteiraBrl,
        pinEmbarque: pin,
        txid,
        codigoPix: gerarPayloadPixCopiaCola({
          valorBrl: itemCompleto.valor_acordado_brl,
          clienteNome: itemCompleto.cliente_nome,
          txid,
        }),
      });

      setClienteNome("");
      setClienteContato("");
      setFeedback(`Corrida confirmada! PIN de embarque: ${pin} • PIX gerado para cobranca.`);
    } catch (err) {
      setFeedback(`Erro ao confirmar agendamento: ${err.message}`);
    } finally {
      setSalvando(false);
    }
  }

  async function handleConfirmarPagamentoPix(agendamento) {
    const split = calcularSplitUberWallet(
      agendamento.valor_acordado_brl,
      agendamento.custo_estimado_brl,
      8
    );

    await atualizarStatusAgendamento(agendamento.id, agendamento.status, {
      status_pagamento: "pago_carteira",
    });

    setAgendamentos((prev) =>
      prev.map((item) =>
        item.id === agendamento.id ? { ...item, status_pagamento: "pago_carteira" } : item
      )
    );

    const novaTx = await registrarTransacaoWallet({
      carteira_id: String(carteira.id).startsWith("wallet-") ? null : carteira.id,
      agendamento_id: String(agendamento.id).startsWith("ag-demo-") ? null : agendamento.id,
      tipo: "credito_corrida",
      descricao: `PIX Recebido • ${agendamento.cliente_nome}`,
      valor_bruto_brl: split.valorBrutoBrl,
      taxa_brl: split.taxaPlataformaBrl,
      valor_liquido_brl: split.repasseCarteiraBrl,
      status: "concluido",
    });

    setTransacoes((prev) => [novaTx, ...prev]);
    setCarteira((prev) => ({
      ...prev,
      saldo_disponivel_brl: Number((Number(prev.saldo_disponivel_brl || 0) + split.repasseCarteiraBrl).toFixed(2)),
      saldo_a_liberar_brl: Number(Math.max(0, Number(prev.saldo_a_liberar_brl || 0) - split.repasseCarteiraBrl).toFixed(2)),
    }));
    setPixCheckoutModal(null);
    setFeedback(`Pagamento PIX de ${brl(agendamento.valor_acordado_brl)} compensado na Carteira!`);
  }

  async function handleIniciarComPin(agendamento) {
    const pinDigitado = (pinValidacaoInputs[agendamento.id] || "").trim();
    if (pinDigitado && pinDigitado !== String(agendamento.pin_embarque)) {
      setFeedback(`PIN incorreto para ${agendamento.cliente_nome}. Confira os 4 digitos com o passageiro.`);
      return;
    }
    await atualizarStatusAgendamento(agendamento.id, "em_rota");
    setAgendamentos((prev) =>
      prev.map((item) => (item.id === agendamento.id ? { ...item, status: "em_rota" } : item))
    );
    setCorridaSelecionadaId(agendamento.id);
    setFeedback(`Embarque validado! Viagem com ${agendamento.cliente_nome} agora esta EM ROTA no mapa.`);
  }

  async function handleConcluirCorrida(agendamento) {
    const novoStatus = agendamento.status === "concluido" ? "confirmado" : "concluido";
    await atualizarStatusAgendamento(agendamento.id, novoStatus);
    setAgendamentos((prev) =>
      prev.map((item) => (item.id === agendamento.id ? { ...item, status: novoStatus } : item))
    );

    if (novoStatus === "concluido" && agendamento.status_pagamento !== "pago_carteira") {
      await handleConfirmarPagamentoPix(agendamento);
    } else {
      setFeedback(
        novoStatus === "concluido"
          ? `Viagem de ${agendamento.cliente_nome} finalizada com sucesso!`
          : `Viagem de ${agendamento.cliente_nome} reaberta.`
      );
    }
  }

  async function handleAplicarExcecao(agendamentoId, tipoExcecao) {
    if (!tipoExcecao) {
      setExcecoesHoje((prev) => prev.filter((e) => e.agendamento_id !== agendamentoId));
      return;
    }
    const criada = await registrarExcecaoDiaria({
      agendamento_id: agendamentoId,
      tipo_excecao: tipoExcecao,
    });
    setExcecoesHoje((prev) => [
      ...prev.filter((e) => e.agendamento_id !== agendamentoId),
      criada,
    ]);
  }

  async function handleSaquePixInstantaneo(e) {
    e.preventDefault();
    const valor = Number(valorSaqueInput || 0);
    if (valor <= 0 || valor > Number(carteira.saldo_disponivel_brl || 0)) {
      setFeedback("Informe um valor valido dentro do seu saldo disponivel para saque PIX.");
      return;
    }
    const e2e = `E18236120${Date.now()}`;
    await registrarSaquePixWallet({
      carteira_id: String(carteira.id).startsWith("wallet-") ? null : carteira.id,
      chave_pix_destino: chavePixInput,
      valor_brl: valor,
      taxa_saque_brl: 0,
      comprovante_e2e: e2e,
      status: "pago",
    });

    const txSaque = await registrarTransacaoWallet({
      carteira_id: String(carteira.id).startsWith("wallet-") ? null : carteira.id,
      tipo: "saque_pix",
      descricao: `Saque PIX Instantaneo • Chave ${chavePixInput}`,
      valor_bruto_brl: -valor,
      taxa_brl: 0,
      valor_liquido_brl: -valor,
      status: "concluido",
    });

    setTransacoes((prev) => [txSaque, ...prev]);
    setCarteira((prev) => ({
      ...prev,
      chave_pix: chavePixInput,
      saldo_disponivel_brl: Number((Number(prev.saldo_disponivel_brl || 0) - valor).toFixed(2)),
    }));
    setFeedback(`Transferencia PIX de ${brl(valor)} enviada na hora! Comprovante: ${e2e.slice(0, 16)}...`);
  }

  async function handleEnviarPerguntaIa(eOrPrompt) {
    if (eOrPrompt && typeof eOrPrompt.preventDefault === "function") {
      eOrPrompt.preventDefault();
    }
    const textoPergunta =
      typeof eOrPrompt === "string" ? eOrPrompt : perguntaIa.trim();
    if (!textoPergunta) return;

    const msgUsuario = {
      id: "u-" + Date.now(),
      autor: "user",
      texto: textoPergunta,
    };
    setMensagensIa((prev) => [...prev, msgUsuario]);
    if (typeof eOrPrompt !== "string") setPerguntaIa("");
    setEnviandoIa(true);

    try {
      const respIa = await consultarCopilotoIa({
        pergunta: textoPergunta,
        modo: modoVisualizacao,
        contexto: {
          rota: rotaSelecionada,
          plano: planoSelecionado,
          simulacao,
          corridaAtiva: corridaAtivaMapa,
          carteira,
          ganhosHoje: ganhosHojeWallet,
        },
        historico: mensagensIa,
      });

      setMensagensIa((prev) => [
        ...prev,
        {
          id: "ia-" + (Date.now() + 1),
          autor: "ia",
          origem: respIa.origem,
          texto: respIa.texto,
        },
      ]);
    } finally {
      setEnviandoIa(false);
    }
  }

  async function handleRegistrarCampanha(e) {
    e.preventDefault();
    const payload = {
      nome_campanha: nomeCampanha.trim() || "Campanha Local Pouso Alegre",
      canal: "WhatsApp / Meta Ads Local",
      segmentacao_regiao: "Pouso Alegre, MG",
      oferta_foco: "Rota Fixa e Entregas Lojista",
      gasto_anuncio_brl: Number(gastoCampanha || 0),
      cliques: Number(cliquesCampanha || 0),
      contatos: Number(contatosCampanha || 0),
      fechamentos: Number(fechamentosCampanha || 0),
      receita_gerada_brl: Number(receitaCampanha || 0),
    };
    const salva = await registrarMetricaCampanha(payload);
    setCampanhas((prev) => [salva, ...prev]);
    setNomeCampanha("");
    setFeedback("Metrica de campanha registrada!");
  }

  return (
    <div style={S.page}>
      <header style={S.topbar}>
        <div style={S.topbarInner}>
          <div style={S.brandBox}>
            <div style={S.logoMark}>RV</div>
            <div>
              <h1 style={S.brandTitle}>RotaViva Pouso Alegre</h1>
              <p style={S.brandSub}>
                Mobilidade inteligente, rotas fixas e entregas com carteira PIX instantanea
              </p>
            </div>
          </div>

          <div style={S.headerRight}>
            <div style={S.viewToggle}>
              <button
                type="button"
                onClick={() => setModoVisualizacao("motorista")}
                style={modoVisualizacao === "motorista" ? S.viewBtnActive : S.viewBtn}
              >
                Motorista
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacao("passageiro")}
                style={modoVisualizacao === "passageiro" ? S.viewBtnActive : S.viewBtn}
              >
                Passageiro
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAbaAtiva("wallet")}
              style={S.walletPillBtn}
            >
              <span style={S.walletPillLabel}>Saldo Carteira</span>
              <strong style={S.walletPillValue}>{brl(carteira.saldo_disponivel_brl)}</strong>
            </button>
            <span style={S.cityPill}>Pouso Alegre • MG</span>
          </div>
        </div>
      </header>

      <main style={S.container}>
        <nav style={S.tabs}>
          <button
            type="button"
            onClick={() => setAbaAtiva("simular")}
            style={abaAtiva === "simular" ? S.tabActive : S.tab}
          >
            1. Mapa & Agendar
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("motorista")}
            style={abaAtiva === "motorista" ? S.tabActive : S.tab}
          >
            2. Corridas & PIN ({agendamentos.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("wallet")}
            style={abaAtiva === "wallet" ? S.tabActive : S.tab}
          >
            3. Carteira & Ganhos
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("campanhas")}
            style={abaAtiva === "campanhas" ? S.tabActive : S.tab}
          >
            4. Campanhas PA
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("ia")}
            style={abaAtiva === "ia" ? S.tabActive : S.tab}
          >
            5. IA RotaViva
          </button>
        </nav>

        {feedback && (
          <div style={S.toast}>
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback("")} style={S.toastClose}>
              Fechar
            </button>
          </div>
        )}

        {pixCheckoutModal && (
          <div style={S.pixBanner}>
            <div style={S.pixBannerTop}>
              <div>
                <span style={S.pixTag}>COBRANCA PIX GERADA • CODIGO PIN {pixCheckoutModal.pinEmbarque}</span>
                <h3 style={S.pixTitle}>
                  {pixCheckoutModal.clienteNome} — {brl(pixCheckoutModal.valorBrl)}
                </h3>
                <p style={S.pixSub}>
                  Repasse liquido para sua carteira apos taxa operacional (5%):{" "}
                  <strong>{brl(pixCheckoutModal.repasseMotoristaBrl)}</strong>
                </p>
              </div>
              <div style={S.pixActions}>
                <button
                  type="button"
                  style={S.btnSecondary}
                  onClick={() => {
                    navigator.clipboard?.writeText(pixCheckoutModal.codigoPix);
                    setFeedback("Codigo PIX Copia e Cola copiado para enviar no WhatsApp!");
                  }}
                >
                  Copiar PIX Copia e Cola
                </button>
                <button
                  type="button"
                  style={S.btnPrimary}
                  onClick={() =>
                    handleConfirmarPagamentoPix({
                      id: pixCheckoutModal.agendamentoId,
                      cliente_nome: pixCheckoutModal.clienteNome,
                      valor_acordado_brl: pixCheckoutModal.valorBrl,
                      custo_estimado_brl: simulacao.custoDetalhado.custoTotal,
                      status: "confirmado",
                    })
                  }
                >
                  Confirmar Recebimento PIX na Carteira
                </button>
              </div>
            </div>
            <input
              readOnly
              value={pixCheckoutModal.codigoPix}
              style={S.pixCodeInput}
              onClick={(e) => e.target.select()}
            />
          </div>
        )}

        {abaAtiva === "simular" && (
          <div style={S.gridTwo}>
            <form onSubmit={handleConfirmarAgendamento} style={S.card}>
              <h2 style={S.cardTitle}>Solicitar / Agendar Rota em Pouso Alegre</h2>
              <p style={S.cardDesc}>
                Tarifa travada sem dinamica abusiva, com PIN de seguranca e acerto PIX.
              </p>

              <label style={S.label}>Corredor / Rota em Pouso Alegre</label>
              <select value={rotaId} onChange={(e) => setRotaId(e.target.value)} style={S.input}>
                {rotas.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nome} ({r.distancia_km} km)
                  </option>
                ))}
              </select>

              <label style={S.label}>Modalidade / Tarifa</label>
              <select value={planoId} onChange={(e) => setPlanoId(e.target.value)} style={S.input}>
                {planos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — {brl(p.preco_brl)}
                  </option>
                ))}
              </select>

              <div style={S.rowTwo}>
                <div>
                  <label style={S.label}>Passageiros / Vagas</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={ocupacaoPassageiros}
                    onChange={(e) => setOcupacaoPassageiros(e.target.value)}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Volumes / Entregas</label>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    value={volumesAgendados}
                    onChange={(e) => setVolumesAgendados(e.target.value)}
                    style={S.input}
                  />
                </div>
              </div>

              <label style={S.label}>Forma de Pagamento</label>
              <select
                value={condicaoPagamento}
                onChange={(e) => setCondicaoPagamento(e.target.value)}
                style={S.input}
              >
                <option value="pix_combinado">PIX Instantaneo (QR Code / Copia e Cola)</option>
                <option value="pix_semanal">PIX Semanal Antecipado (Seg a Sex)</option>
                <option value="acerto_lote">Carteira Lojista (Acerto por Lote)</option>
              </select>

              <div style={S.rowTwo}>
                <div>
                  <label style={S.label}>Nome do passageiro / lojista</label>
                  <input
                    type="text"
                    placeholder="Ex.: Mariana Souza / Loja Centro"
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    style={S.input}
                    required
                  />
                </div>
                <div>
                  <label style={S.label}>WhatsApp / telefone</label>
                  <input
                    type="text"
                    placeholder="(35) 99999-0000"
                    value={clienteContato}
                    onChange={(e) => setClienteContato(e.target.value)}
                    style={S.input}
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={salvando} style={{ ...S.btnPrimary, width: "100%", marginTop: 14 }}>
                {salvando ? "Gerando corrida e PIX..." : "Confirmar Corrida + Gerar PIN & PIX"}
              </button>
            </form>

            <div style={S.stackCol}>
              <MapaRealPousoAlegre
                corredor={corredorMapaAtivo}
                tarifaRotaViva={Number(planoSelecionado?.preco_brl || 22)}
                modoVisualizacao={modoVisualizacao}
              />

              <div style={S.card}>
                <h2 style={S.cardTitle}>Transparencia Financeira da Corrida</h2>
                <p style={S.cardDesc}>
                  Comparativo entre valor pago pelo cliente, repasse na carteira e lucro real.
                </p>

                <div style={S.kpiGrid}>
                  <div style={S.kpiBox}>
                    <span style={S.kpiLabel}>Valor Cobrado (Bruto)</span>
                    <strong style={S.kpiValue}>{brl(simulacao.receitaTotal)}</strong>
                  </div>
                  <div style={S.kpiBox}>
                    <span style={S.kpiLabel}>Taxa Plataforma (5%)</span>
                    <strong style={S.kpiValue}>-{brl(simulacao.splitWallet.taxaPlataformaBrl)}</strong>
                  </div>
                  <div style={{ ...S.kpiBox, borderColor: "#a7f3d0", background: "#ecfdf5" }}>
                    <span style={S.kpiLabel}>Repasse na Carteira</span>
                    <strong style={{ ...S.kpiValue, color: "#047857" }}>
                      {brl(simulacao.splitWallet.repasseCarteiraBrl)}
                    </strong>
                    <span style={S.kpiHint}>
                      Liquido apos combustivel: {brl(simulacao.splitWallet.lucroRealMotoristaBrl)}
                    </span>
                  </div>
                  <div style={{ ...S.kpiBox, borderColor: "#bae6fd", background: "#f0f9ff" }}>
                    <span style={S.kpiLabel}>Vantagem vs. Uber/99</span>
                    <strong style={{ ...S.kpiValue, color: "#0369a1" }}>
                      -{simulacao.economiaClientePct}%
                    </strong>
                    <span style={S.kpiHint}>
                      Cliente economiza {brl(simulacao.economiaReaisCliente)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {abaAtiva === "motorista" && (
          <div style={S.stackCol}>
            <MapaRealPousoAlegre
              corredor={corredorCorridaAtiva}
              statusCorrida={corridaAtivaMapa?.status || "confirmado"}
              tarifaRotaViva={Number(corridaAtivaMapa?.valor_acordado_brl || 22)}
              corridaAtiva={corridaAtivaMapa}
              modoVisualizacao={modoVisualizacao}
            />

            <div style={S.card}>
              <h2 style={S.cardTitle}>Operacao em Tempo Real • Pouso Alegre</h2>
              <p style={S.cardDesc}>
                Selecione uma corrida para acompanhar no mapa, valide o PIN de 4 digitos e receba via PIX.
              </p>
              <div style={S.kpiGridFour}>
                <div style={S.kpiBox}>
                  <span style={S.kpiLabel}>Passageiros ativos</span>
                  <strong style={S.kpiValue}>{agendaConsolidada.resumoDia.passageirosAtivos}</strong>
                </div>
                <div style={S.kpiBox}>
                  <span style={S.kpiLabel}>Volumes / Entregas</span>
                  <strong style={S.kpiValue}>{agendaConsolidada.resumoDia.volumesAtivos}</strong>
                </div>
                <div style={S.kpiBox}>
                  <span style={S.kpiLabel}>Faturamento / Custo</span>
                  <strong style={S.kpiValue}>
                    {brl(agendaConsolidada.resumoDia.receitaPrevistaAtiva)} /{" "}
                    {brl(agendaConsolidada.resumoDia.custoEstimadoAtivo)}
                  </strong>
                </div>
                <div style={{ ...S.kpiBox, borderColor: "#a7f3d0", background: "#ecfdf5" }}>
                  <span style={S.kpiLabel}>Liquido Previsto</span>
                  <strong style={{ ...S.kpiValue, color: "#047857" }}>
                    {brl(agendaConsolidada.resumoDia.ganhoLiquidoPrevisto)}
                  </strong>
                </div>
              </div>
            </div>

            {agendaConsolidada.itensProcessados.map((item) => {
              const selecionada = item.id === corridaSelecionadaId;
              return (
                <div
                  key={item.id}
                  style={{
                    ...S.card,
                    borderColor: selecionada ? "#10b981" : "#e2e8f0",
                    borderWidth: selecionada ? 2 : 1,
                  }}
                >
                  <div style={S.itemTop}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong style={{ fontSize: 16, color: "#0f172a" }}>{item.cliente_nome}</strong>
                        <span style={S.pinBadge}>PIN: {item.pin_embarque}</span>
                        <span
                          style={
                            item.status_pagamento === "pago_carteira"
                              ? S.paidBadge
                              : S.pendingPayBadge
                          }
                        >
                          {item.status_pagamento === "pago_carteira"
                            ? "PIX Pago na Carteira"
                            : "PIX Pendente"}
                        </span>
                      </div>
                      <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 13 }}>
                        {item.origem} → {item.destino}
                      </p>
                      <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                        Horario: {item.horarioEfetivoIda} • Valor: {brl(item.receitaAjustadaBrl)} •
                        Passageiros: {item.passageirosContabilizados} • Volumes: {item.volumesContabilizados}
                      </p>
                    </div>

                    <span
                      style={
                        item.status === "concluido"
                          ? S.statusDone
                          : item.status === "em_rota"
                          ? S.statusInRoute
                          : S.statusOpen
                      }
                    >
                      {item.status === "em_rota" ? "EM ROTA" : item.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={S.actionBar}>
                    <button
                      type="button"
                      style={S.btnGhost}
                      onClick={() => setCorridaSelecionadaId(item.id)}
                    >
                      {selecionada ? "No Mapa Agora" : "Ver no Mapa"}
                    </button>

                    {item.status === "confirmado" && (
                      <div style={S.pinBox}>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder={`PIN (${item.pin_embarque})`}
                          value={pinValidacaoInputs[item.id] || ""}
                          onChange={(e) =>
                            setPinValidacaoInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          style={S.pinInput}
                        />
                        <button
                          type="button"
                          style={S.btnBlue}
                          onClick={() => handleIniciarComPin(item)}
                        >
                          Validar PIN & Iniciar Corrida
                        </button>
                      </div>
                    )}

                    {item.status_pagamento !== "pago_carteira" && (
                      <button
                        type="button"
                        style={S.btnSecondary}
                        onClick={() => handleConfirmarPagamentoPix(item)}
                      >
                        Dar Baixa PIX ({brl(item.valor_acordado_brl)})
                      </button>
                    )}

                    <button
                      type="button"
                      style={S.btnGhost}
                      onClick={() => handleAplicarExcecao(item.id, "nao_vai_volta")}
                    >
                      Nao vai na volta
                    </button>
                    <button
                      type="button"
                      style={S.btnGhost}
                      onClick={() => handleAplicarExcecao(item.id, "no_show")}
                    >
                      No-show
                    </button>
                    {item.excecaoAplicada && (
                      <button
                        type="button"
                        style={S.btnGhost}
                        onClick={() => handleAplicarExcecao(item.id, null)}
                      >
                        Limpar excecao
                      </button>
                    )}

                    <button
                      type="button"
                      style={S.btnDark}
                      onClick={() => handleConcluirCorrida(item)}
                    >
                      {item.status === "concluido" ? "Reabrir" : "Concluir Corrida"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {abaAtiva === "wallet" && (
          <div style={S.stackCol}>
            <div style={S.walletHero}>
              <div style={S.walletHeroGrid}>
                <div>
                  <span style={S.walletEyebrow}>CARTEIRA ROTAVIVA • UBER WALLET STYLE</span>
                  <div style={S.walletMainBalance}>{brl(carteira.saldo_disponivel_brl)}</div>
                  <p style={S.walletSubText}>
                    Disponivel para transferencia PIX imediata • A liberar (em andamento):{" "}
                    <strong>{brl(carteira.saldo_a_liberar_brl)}</strong>
                  </p>
                </div>

                <div style={S.goalBox}>
                  <div style={S.goalTop}>
                    <span>Meta Diaria de Ganhos</span>
                    <strong>
                      {brl(ganhosHojeWallet)} / {brl(carteira.meta_diaria_brl)} ({progressoMetaPct}%)
                    </strong>
                  </div>
                  <div style={S.progressTrack}>
                    <div style={{ ...S.progressFill, width: `${progressoMetaPct}%` }} />
                  </div>
                  <span style={S.goalHint}>
                    Taxa operacional fixa de apenas 5% (contra 25% a 40% nos apps tradicionais).
                  </span>
                </div>
              </div>
            </div>

            <div style={S.gridTwo}>
              <form onSubmit={handleSaquePixInstantaneo} style={S.card}>
                <h2 style={S.cardTitle}>Transferencia Instantanea (PIX)</h2>
                <p style={S.cardDesc}>
                  Saque seu saldo disponivel a qualquer hora com tarifa zero de transferencia.
                </p>

                <label style={S.label}>Chave PIX de Destino</label>
                <input
                  type="text"
                  value={chavePixInput}
                  onChange={(e) => setChavePixInput(e.target.value)}
                  style={S.input}
                  required
                />

                <label style={S.label}>Valor do Saque (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={carteira.saldo_disponivel_brl}
                  value={valorSaqueInput}
                  onChange={(e) => setValorSaqueInput(e.target.value)}
                  style={S.input}
                  required
                />

                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button
                    type="button"
                    style={S.btnGhost}
                    onClick={() => setValorSaqueInput(String(carteira.saldo_disponivel_brl))}
                  >
                    Sacar Tudo ({brl(carteira.saldo_disponivel_brl)})
                  </button>
                </div>

                <button type="submit" style={{ ...S.btnPrimary, width: "100%", marginTop: 14 }}>
                  Transferir Agora via PIX
                </button>
              </form>

              <div style={S.card}>
                <h2 style={S.cardTitle}>Extrato de Ganhos & Recibos</h2>
                <p style={S.cardDesc}>
                  Clique em qualquer lancamento para abrir o recibo estilo Uber com detalhamento de taxas.
                </p>

                {reciboSelecionado && (
                  <div style={S.receiptBox}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>Recibo Detalhado da Movimentacao</strong>
                      <button
                        type="button"
                        style={S.btnGhost}
                        onClick={() => setReciboSelecionado(null)}
                      >
                        Fechar Recibo
                      </button>
                    </div>
                    <p style={{ margin: "6px 0", fontSize: 13, color: "#334155" }}>
                      {reciboSelecionado.descricao}
                    </p>
                    <div style={S.receiptRow}>
                      <span>Valor Bruto da Corrida / Lote:</span>
                      <strong>{brl(reciboSelecionado.valor_bruto_brl)}</strong>
                    </div>
                    <div style={S.receiptRow}>
                      <span>Taxa Operacional Plataforma (5%):</span>
                      <span>-{brl(reciboSelecionado.taxa_brl)}</span>
                    </div>
                    <div style={{ ...S.receiptRow, borderTop: "1px solid #cbd5e1", paddingTop: 6 }}>
                      <span>Valor Liquido Creditado na Carteira:</span>
                      <strong style={{ color: "#047857" }}>
                        {brl(reciboSelecionado.valor_liquido_brl)}
                      </strong>
                    </div>
                  </div>
                )}

                <div style={S.ledgerList}>
                  {transacoes.map((tx) => {
                    const positivo = Number(tx.valor_liquido_brl) >= 0;
                    return (
                      <div
                        key={tx.id}
                        style={S.ledgerItem}
                        onClick={() => setReciboSelecionado(tx)}
                      >
                        <div>
                          <strong style={{ fontSize: 14, color: "#0f172a" }}>{tx.descricao}</strong>
                          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                            {new Date(tx.criado_em || Date.now()).toLocaleString("pt-BR")} •{" "}
                            {tx.status.toUpperCase()}
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <strong
                            style={{
                              fontSize: 15,
                              color: positivo ? "#059669" : "#dc2626",
                            }}
                          >
                            {positivo ? `+${brl(tx.valor_liquido_brl)}` : brl(tx.valor_liquido_brl)}
                          </strong>
                          <div style={{ fontSize: 11, color: "#64748b" }}>Ver recibo ›</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {abaAtiva === "campanhas" && (
          <div style={S.gridTwo}>
            <form onSubmit={handleRegistrarCampanha} style={S.card}>
              <h2 style={S.cardTitle}>Registrar Metrica de Campanha</h2>
              <p style={S.cardDesc}>Acompanhe custo, cliques, contatos, fechamentos e ROAS local.</p>

              <label style={S.label}>Nome da campanha</label>
              <input
                type="text"
                placeholder="Ex.: Rota Fixa Distrito Industrial - PA"
                value={nomeCampanha}
                onChange={(e) => setNomeCampanha(e.target.value)}
                style={S.input}
                required
              />

              <div style={S.rowTwo}>
                <div>
                  <label style={S.label}>Gasto (R$)</label>
                  <input
                    type="number"
                    value={gastoCampanha}
                    onChange={(e) => setGastoCampanha(e.target.value)}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Cliques</label>
                  <input
                    type="number"
                    value={cliquesCampanha}
                    onChange={(e) => setCliquesCampanha(e.target.value)}
                    style={S.input}
                  />
                </div>
              </div>

              <div style={S.rowTwo}>
                <div>
                  <label style={S.label}>Contatos</label>
                  <input
                    type="number"
                    value={contatosCampanha}
                    onChange={(e) => setContatosCampanha(e.target.value)}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Fechamentos</label>
                  <input
                    type="number"
                    value={fechamentosCampanha}
                    onChange={(e) => setFechamentosCampanha(e.target.value)}
                    style={S.input}
                  />
                </div>
              </div>

              <label style={S.label}>Receita gerada (R$)</label>
              <input
                type="number"
                value={receitaCampanha}
                onChange={(e) => setReceitaCampanha(e.target.value)}
                style={S.input}
              />

              <button type="submit" style={{ ...S.btnPrimary, width: "100%", marginTop: 14 }}>
                Registrar Metrica
              </button>
            </form>

            <div style={S.stackCol}>
              {campanhas.map((camp) => {
                const m = avaliarCampanhaLocal(camp);
                return (
                  <div key={camp.id} style={S.card}>
                    <strong style={{ fontSize: 16, color: "#0f172a" }}>{camp.nome_campanha}</strong>
                    <p style={{ margin: "4px 0 8px", color: "#64748b", fontSize: 13 }}>
                      {camp.segmentacao_regiao} ({camp.canal})
                    </p>
                    <p style={{ margin: "0 0 8px", color: "#334155", fontSize: 13 }}>
                      Gasto: {brl(camp.gasto_anuncio_brl)} | Cliques: {camp.cliques} | Contatos:{" "}
                      {camp.contatos} | Fechamentos: {camp.fechamentos} | Receita:{" "}
                      {brl(camp.receita_gerada_brl)}
                    </p>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#047857" }}>
                      CPC: {brl(m.cpc)} | CPL: {brl(m.cpl)} | CAC: {brl(m.cac)} | Conversao:{" "}
                      {m.taxaConversaoContatoFechamentoPct}% | ROAS: {m.roas}x | Liquido:{" "}
                      {brl(m.resultadoLiquidoCampanha)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {abaAtiva === "ia" && (
          <div style={S.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={S.cardTitle}>IA RotaViva • Copiloto Motorista & Passageiro</h2>
                <p style={S.cardDesc}>
                  Assistente inteligente conectado as rotas de Pouso Alegre, PIN de embarque, carteira PIX e comparativo vs. Uber/99.
                </p>
              </div>
              <span style={S.badgeGreen}>Modo ativo: {modoVisualizacao.toUpperCase()}</span>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {[
                { label: "Gerar msg WhatsApp + PIN", prompt: "Gerar mensagem de WhatsApp com PIN e PIX" },
                { label: "Comparar tarifa vs Uber/99", prompt: "Quanto o cliente economiza comparado com Uber e 99?" },
                { label: "Analisar lucro e carteira", prompt: "Como esta meu lucro, taxa e meta diaria na carteira?" },
                { label: "Regra: nao vai na volta", prompt: "O passageiro avisou que nao vai na volta hoje, como fica?" },
              ].map((atalho) => (
                <button
                  key={atalho.label}
                  type="button"
                  style={S.btnGhost}
                  onClick={() => handleEnviarPerguntaIa(atalho.prompt)}
                >
                  {atalho.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto", marginBottom: 14, padding: 12, backgroundColor: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              {mensagensIa.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.autor === "user" ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    backgroundColor: m.autor === "user" ? "#0f172a" : "#ffffff",
                    color: m.autor === "user" ? "#ffffff" : "#0f172a",
                    border: m.autor === "user" ? "none" : "1px solid #cbd5e1",
                    borderRadius: 12,
                    padding: "10px 14px",
                    fontSize: 13,
                    whiteSpace: "pre-line",
                  }}
                >
                  {m.autor === "ia" && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#059669" }}>{m.origem}</span>
                      <button
                        type="button"
                        style={{ border: "none", background: "transparent", color: "#2563eb", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                        onClick={() => {
                          navigator.clipboard?.writeText(m.texto);
                          setFeedback("Resposta copiada para a area de transferencia!");
                        }}
                      >
                        Copiar
                      </button>
                    </div>
                  )}
                  <div>{m.texto}</div>
                </div>
              ))}
              {enviandoIa && (
                <div style={{ fontSize: 12, color: "#047857", fontWeight: 700 }}>
                  IA analisando rota, carteira e contexto de Pouso Alegre...
                </div>
              )}
            </div>

            <form onSubmit={handleEnviarPerguntaIa} style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                placeholder="Pergunte algo para o motorista ou passageiro (ex.: gerar mensagem WhatsApp, calcular lucro, comparar com Uber)..."
                value={perguntaIa}
                onChange={(e) => setPerguntaIa(e.target.value)}
                style={{ ...S.input, marginTop: 0 }}
              />
              <button type="submit" disabled={enviandoIa} style={S.btnPrimary}>
                Perguntar
              </button>
            </form>
          </div>
        )}

      </main>
    </div>
  );
}

const S = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#f1f5f9",
    color: "#0f172a",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
  },
  topbar: {
    backgroundColor: "#090d16",
    color: "#ffffff",
    padding: "16px 24px",
    borderBottom: "1px solid #1e293b",
  },
  topbarInner: {
    maxWidth: 1180,
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
  },
  brandBox: { display: "flex", alignItems: "center", gap: 12 },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#10b981",
    color: "#042f2e",
    fontWeight: 800,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 16,
  },
  brandTitle: { margin: 0, fontSize: 19, fontWeight: 700 },
  brandSub: { margin: "2px 0 0", fontSize: 13, color: "#94a3b8" },
  headerRight: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  viewToggle: {
    display: "flex",
    backgroundColor: "#111827",
    border: "1px solid #334155",
    borderRadius: 999,
    padding: 3,
  },
  viewBtn: {
    border: "none",
    background: "transparent",
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: 999,
    cursor: "pointer",
  },
  viewBtnActive: {
    border: "none",
    background: "#10b981",
    color: "#042f2e",
    fontSize: 12,
    fontWeight: 800,
    padding: "4px 10px",
    borderRadius: 999,
    cursor: "pointer",
  },
  walletPillBtn: {
    backgroundColor: "#111827",
    border: "1px solid #334155",
    borderRadius: 999,
    padding: "6px 14px",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
  },
  walletPillLabel: { fontSize: 12, color: "#94a3b8" },
  walletPillValue: { fontSize: 14, color: "#34d399" },
  cityPill: {
    backgroundColor: "#064e3b",
    color: "#6ee7b7",
    border: "1px solid #047857",
    padding: "6px 12px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
  },
  container: { maxWidth: 1180, margin: "0 auto", padding: "22px 20px 48px" },
  tabs: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: 6,
    backgroundColor: "#e2e8f0",
    padding: 6,
    borderRadius: 12,
    marginBottom: 20,
  },
  tab: {
    border: "none",
    background: "transparent",
    padding: "10px 12px",
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 13,
    color: "#334155",
    cursor: "pointer",
  },
  tabActive: {
    border: "none",
    background: "#ffffff",
    padding: "10px 12px",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 13,
    color: "#0f172a",
    boxShadow: "0 1px 3px rgba(15,23,42,0.08)",
    cursor: "pointer",
  },
  toast: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #6ee7b7",
    color: "#065f46",
    padding: "12px 16px",
    borderRadius: 10,
    marginBottom: 16,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 13,
    fontWeight: 600,
  },
  toastClose: {
    border: "none",
    background: "transparent",
    color: "#047857",
    fontWeight: 700,
    cursor: "pointer",
  },
  pixBanner: {
    backgroundColor: "#ffffff",
    border: "2px solid #10b981",
    borderRadius: 14,
    padding: 18,
    marginBottom: 20,
    boxShadow: "0 4px 12px rgba(16,185,129,0.12)",
  },
  pixBannerTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 10,
  },
  pixTag: {
    fontSize: 11,
    fontWeight: 800,
    color: "#047857",
    backgroundColor: "#d1fae5",
    padding: "3px 8px",
    borderRadius: 6,
  },
  pixTitle: { margin: "6px 0 2px", fontSize: 18, fontWeight: 700 },
  pixSub: { margin: 0, fontSize: 13, color: "#475569" },
  pixActions: { display: "flex", gap: 8, flexWrap: "wrap" },
  pixCodeInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    backgroundColor: "#f8fafc",
    fontSize: 12,
    color: "#334155",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: 20,
    alignItems: "start",
  },
  stackCol: { display: "flex", flexDirection: "column", gap: 16 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 20,
    border: "1px solid #e2e8f0",
    boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
  },
  cardTitle: { margin: "0 0 4px", fontSize: 18, fontWeight: 700, color: "#0f172a" },
  cardDesc: { margin: "0 0 14px", fontSize: 13, color: "#64748b" },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    color: "#334155",
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: 9,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    backgroundColor: "#ffffff",
    color: "#0f172a",
  },
  rowTwo: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  mapCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    border: "1px solid #e2e8f0",
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
  },
  mapHeader: {
    padding: "14px 18px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    borderBottom: "1px solid #e2e8f0",
  },
  mapEyebrow: { fontSize: 11, fontWeight: 800, color: "#059669", letterSpacing: 0.4 },
  mapTitle: { margin: "2px 0 0", fontSize: 16, fontWeight: 700 },
  mapBadges: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" },
  badgeDark: {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
  },
  gmapsBtn: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    textDecoration: "none",
    padding: "5px 11px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
  },
  leafletBox: { height: 245, width: "100%", zIndex: 1 },
  liveTripStrip: {
    padding: "9px 18px",
    backgroundColor: "#ecfdf5",
    borderTop: "1px solid #a7f3d0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    fontSize: 13,
  },
  pinInline: {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    padding: "2px 7px",
    borderRadius: 5,
    fontWeight: 800,
  },
  compareBar: {
    padding: "12px 18px",
    backgroundColor: "#f8fafc",
    borderTop: "1px solid #e2e8f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  compareCol: { display: "flex", flexDirection: "column" },
  compareLabel: { fontSize: 11, color: "#64748b", fontWeight: 600 },
  compareStrike: { fontSize: 15, color: "#94a3b8", textDecoration: "line-through" },
  compareGood: { fontSize: 17, color: "#059669" },
  compareDivider: { width: 1, height: 28, backgroundColor: "#cbd5e1" },
  compareBadgeBox: { marginLeft: "auto" },
  comparePill: {
    backgroundColor: "#d1fae5",
    color: "#065f46",
    fontWeight: 700,
    fontSize: 12,
    padding: "5px 10px",
    borderRadius: 999,
  },
  kpiGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  kpiGridFour: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 12,
  },
  kpiBox: {
    border: "1px solid #e2e8f0",
    borderRadius: 11,
    padding: 14,
    backgroundColor: "#f8fafc",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  kpiLabel: { fontSize: 12, color: "#64748b", fontWeight: 600 },
  kpiValue: { fontSize: 20, color: "#0f172a", fontWeight: 800 },
  kpiHint: { fontSize: 11, color: "#475569" },
  itemTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    flexWrap: "wrap",
  },
  pinBadge: {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    fontSize: 11,
    fontWeight: 800,
    padding: "2px 8px",
    borderRadius: 6,
  },
  paidBadge: {
    backgroundColor: "#dcfce7",
    color: "#166534",
    fontSize: 11,
    fontWeight: 700,
    padding: "2px 8px",
    borderRadius: 6,
  },
  pendingPayBadge: {
    backgroundColor: "#fef3c7",
    color: "#92400e",
    fontSize: 11,
    fontWeight: 700,
    padding: "2px 8px",
    borderRadius: 6,
  },
  statusOpen: {
    backgroundColor: "#dbeafe",
    color: "#1e40af",
    fontSize: 12,
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: 999,
  },
  statusInRoute: {
    backgroundColor: "#fef3c7",
    color: "#b45309",
    fontSize: 12,
    fontWeight: 800,
    padding: "4px 10px",
    borderRadius: 999,
  },
  statusDone: {
    backgroundColor: "#dcfce7",
    color: "#166534",
    fontSize: 12,
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: 999,
  },
  actionBar: {
    marginTop: 14,
    paddingTop: 12,
    borderTop: "1px solid #f1f5f9",
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    alignItems: "center",
  },
  pinBox: { display: "flex", gap: 6, alignItems: "center" },
  pinInput: {
    width: 96,
    padding: "7px 9px",
    borderRadius: 8,
    border: "1px solid #94a3b8",
    fontSize: 13,
    fontWeight: 700,
  },
  btnPrimary: {
    backgroundColor: "#10b981",
    color: "#ffffff",
    border: "none",
    padding: "11px 16px",
    borderRadius: 9,
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
  },
  btnSecondary: {
    backgroundColor: "#ecfdf5",
    color: "#047857",
    border: "1px solid #6ee7b7",
    padding: "8px 12px",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer",
  },
  btnBlue: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    border: "none",
    padding: "8px 12px",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer",
  },
  btnDark: {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    border: "none",
    padding: "8px 14px",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer",
  },
  btnGhost: {
    backgroundColor: "#f8fafc",
    color: "#334155",
    border: "1px solid #cbd5e1",
    padding: "7px 11px",
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 12,
    cursor: "pointer",
  },
  walletHero: {
    backgroundColor: "#090d16",
    color: "#ffffff",
    borderRadius: 16,
    padding: 24,
    border: "1px solid #1e293b",
  },
  walletHeroGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 20,
    alignItems: "center",
  },
  walletEyebrow: { fontSize: 11, fontWeight: 800, color: "#34d399", letterSpacing: 0.6 },
  walletMainBalance: { fontSize: 36, fontWeight: 800, margin: "6px 0", color: "#ffffff" },
  walletSubText: { margin: 0, fontSize: 13, color: "#94a3b8" },
  goalBox: {
    backgroundColor: "#111827",
    border: "1px solid #1f2937",
    borderRadius: 12,
    padding: 16,
  },
  goalTop: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 13,
    marginBottom: 8,
    color: "#e2e8f0",
  },
  progressTrack: {
    height: 10,
    backgroundColor: "#1e293b",
    borderRadius: 999,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: { height: "100%", backgroundColor: "#10b981", borderRadius: 999 },
  goalHint: { fontSize: 12, color: "#94a3b8" },
  receiptBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #cbd5e1",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  receiptRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 13,
    marginTop: 4,
    color: "#1e293b",
  },
  ledgerList: { display: "flex", flexDirection: "column", gap: 8 },
  ledgerItem: {
    padding: "11px 12px",
    borderRadius: 10,
    border: "1px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    backgroundColor: "#ffffff",
  },
};
