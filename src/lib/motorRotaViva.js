export const CORREDORES_MAPA_PA = [
  {
    id: "sao-cristovao-di",
    matchNome: "Sao Cristovao",
    label: "São Cristóvão → Distrito Industrial",
    distanciaKm: 11.5,
    tempoMin: 22,
    precoUber99Estimado: 29.9,
    origemCoord: { x: 24, y: 34, bairro: "Bairro São Cristóvão" },
    destinoCoord: { x: 82, y: 74, bairro: "Distrito Industrial" },
    pontosIntermediarios: [
      { x: 42, y: 45, nome: "Av. Vicente Simões" },
      { x: 63, y: 60, nome: "Trevo Fernão Dias (BR-381)" },
    ],
  },
  {
    id: "fatima-centro",
    matchNome: "Fatima",
    label: "Fátima → Centro / Polos de Serviço",
    distanciaKm: 6.5,
    tempoMin: 14,
    precoUber99Estimado: 21.5,
    origemCoord: { x: 28, y: 72, bairro: "Bairro Fátima" },
    destinoCoord: { x: 54, y: 42, bairro: "Centro / Praça Senador José Bento" },
    pontosIntermediarios: [
      { x: 40, y: 58, nome: "Av. Dr. Lisboa" },
    ],
  },
  {
    id: "coletas-comerciais",
    matchNome: "Coletas",
    label: "Coletas & Entregas Comerciais PA",
    distanciaKm: 8.0,
    tempoMin: 28,
    precoUber99Estimado: 26.0,
    origemCoord: { x: 54, y: 42, bairro: "Centro Comercial" },
    destinoCoord: { x: 76, y: 28, bairro: "Jardim Guanabara / Santa Edwiges" },
    pontosIntermediarios: [
      { x: 62, y: 36, nome: "São João / Guadalupe" },
    ],
  },
];

export function obterCorredorMapa(nomeRota = "") {
  const normalizado = String(nomeRota)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  return (
    CORREDORES_MAPA_PA.find((c) => normalizado.includes(c.matchNome.toLowerCase())) ||
    CORREDORES_MAPA_PA[0]
  );
}

export function gerarPinEmbarque() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function gerarPayloadPixCopiaCola({ valorBrl = 0, clienteNome = "Cliente", txid = "" }) {
  const valorFormatado = Number(valorBrl || 0).toFixed(2);
  const idLimpo = (txid || `RVPA${Date.now()}`).replace(/[^A-Za-z0-9]/g, "").slice(0, 20);
  const nomeLimpo = String(clienteNome || "ROTAVIVA PA")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .slice(0, 18);
  return `00020126580014BR.GOV.BCB.PIX0136rotaviva.pousoalegre@pix.com.br520400005303986540${valorFormatado.length}${valorFormatado}5802BR5918${nomeLimpo}6013POUSO ALEGRE62140510${idLimpo}6304A1B2`;
}

export function calcularSplitUberWallet(valorBrutoBrl = 0, custoOperacionalBrl = 0, taxaPlataformaPct = 8) {
  const bruto = Number(valorBrutoBrl || 0);
  const custo = Number(custoOperacionalBrl || 0);
  const taxaPlataforma = Number(((bruto * Number(taxaPlataformaPct)) / 100).toFixed(2));
  const repasseCarteira = Number(Math.max(0, bruto - taxaPlataforma).toFixed(2));
  const lucroRealMotorista = Number((repasseCarteira - custo).toFixed(2));

  return {
    valorBrutoBrl: Number(bruto.toFixed(2)),
    taxaPlataformaPct: Number(taxaPlataformaPct),
    taxaPlataformaBrl: taxaPlataforma,
    repasseCarteiraBrl: repasseCarteira,
    custoOperacionalBrl: Number(custo.toFixed(2)),
    lucroRealMotoristaBrl: lucroRealMotorista,
  };
}

export function calcularCustoDeslocamento({
  distanciaKm = 10,
  desvioKm = 2,
  duracaoMin = 25,
  consumoKmLitro = 12,
  precoCombustivelBrl = 6.1,
  custoManutencaoKmBrl = 0.45,
  custoTempoHoraBrl = 22,
  fatorExcecaoMultiplicador = 1,
}) {
  const kmTotais = Math.max(0, (Number(distanciaKm) + Number(desvioKm)) * Number(fatorExcecaoMultiplicador));
  const litrosEstimados = consumoKmLitro > 0 ? kmTotais / Number(consumoKmLitro) : 0;
  const custoCombustivel = litrosEstimados * Number(precoCombustivelBrl);
  const custoManutencao = kmTotais * Number(custoManutencaoKmBrl);
  const custoTempo = ((Number(duracaoMin) * Number(fatorExcecaoMultiplicador)) / 60) * Number(custoTempoHoraBrl);
  const custoTotal = custoCombustivel + custoManutencao + custoTempo;

  return {
    kmTotais: Number(kmTotais.toFixed(2)),
    litrosEstimados: Number(litrosEstimados.toFixed(2)),
    custoCombustivel: Number(custoCombustivel.toFixed(2)),
    custoManutencao: Number(custoManutencao.toFixed(2)),
    custoTempo: Number(custoTempo.toFixed(2)),
    custoTotal: Number(custoTotal.toFixed(2)),
  };
}

export function simularViabilidadeRota({
  rota,
  plano,
  motorista,
  ocupacaoPassageiros = 1,
  volumesAgendados = 1,
  receitaTotalPrevistaBrl = null,
}) {
  const custoDetalhado = calcularCustoDeslocamento({
    distanciaKm: rota?.distancia_km ?? 10,
    desvioKm: rota?.desvio_padrao_km ?? 2,
    duracaoMin: rota?.duracao_min ?? 25,
    consumoKmLitro: motorista?.consumo_km_litro ?? 12,
    precoCombustivelBrl: motorista?.preco_combustivel_brl ?? 6.1,
    custoManutencaoKmBrl: motorista?.custo_manutencao_km_brl ?? 0.45,
    custoTempoHoraBrl: motorista?.custo_tempo_hora_brl ?? 22,
  });

  const capPass = Math.max(1, Number(rota?.capacidade_passageiros ?? motorista?.capacidade_passageiros ?? 4));
  const capVol = Math.max(1, Number(rota?.capacidade_volumes ?? motorista?.capacidade_volumes ?? 6));

  const taxaOcupacaoPass = Math.min(1, Number(ocupacaoPassageiros) / capPass);
  const taxaOcupacaoVol = Math.min(1, Number(volumesAgendados) / capVol);

  const multiplicadorRateio = Math.max(0.55, 1 - (taxaOcupacaoPass * 0.25 + taxaOcupacaoVol * 0.15));
  const custoRateadoPorUnidade = custoDetalhado.custoTotal * multiplicadorRateio;

  const margemMinimaPct = Number(plano?.margem_minima_pct ?? 25);
  const precoBasePlano = Number(plano?.preco_brl ?? 22);
  const referenciaAvulsa = Number(plano?.referencia_corrida_avulsa_brl ?? precoBasePlano * 1.35);

  const receitaTotal =
    receitaTotalPrevistaBrl !== null
      ? Number(receitaTotalPrevistaBrl)
      : plano?.tipo_servico === "entrega"
      ? precoBasePlano * Math.max(1, Number(volumesAgendados))
      : precoBasePlano * Math.max(1, Number(ocupacaoPassageiros));

  const splitWallet = calcularSplitUberWallet(receitaTotal, custoDetalhado.custoTotal, 8);
  const lucroLiquidoEstimado = receitaTotal - custoDetalhado.custoTotal;
  const margemRealPct = receitaTotal > 0 ? (lucroLiquidoEstimado / receitaTotal) * 100 : 0;

  const economiaClientePct =
    referenciaAvulsa > 0
      ? Math.max(0, ((referenciaAvulsa - precoBasePlano) / referenciaAvulsa) * 100)
      : 0;

  const economiaReaisCliente = Math.max(0, referenciaAvulsa - precoBasePlano);
  const dentroDaMargemMinima = margemRealPct >= margemMinimaPct && lucroLiquidoEstimado > 0;

  return {
    custoDetalhado,
    custoRateadoPorUnidade: Number(custoRateadoPorUnidade.toFixed(2)),
    receitaTotal: Number(receitaTotal.toFixed(2)),
    lucroLiquidoEstimado: Number(lucroLiquidoEstimado.toFixed(2)),
    margemRealPct: Number(margemRealPct.toFixed(1)),
    margemMinimaPct,
    referenciaAvulsa: Number(referenciaAvulsa.toFixed(2)),
    economiaClientePct: Number(economiaClientePct.toFixed(1)),
    economiaReaisCliente: Number(economiaReaisCliente.toFixed(2)),
    splitWallet,
    excedeCapacidadePassageiros: Number(ocupacaoPassageiros) > capPass,
    excedeCapacidadeVolumes: Number(volumesAgendados) > capVol,
    dentroDaMargemMinima,
    recomendacao: dentroDaMargemMinima
      ? "Aprovado: tarifa competitiva frente a Uber/99 e margem saudavel na carteira."
      : "Atencao: aumentar ocupacao/encaixe, ajustar tarifa ou revisar horario antes de confirmar.",
  };
}

export function calcularAgendaComExcecoes(agendamentos = [], excecoesHoje = []) {
  const mapaExcecoes = new Map();
  for (const exc of excecoesHoje) {
    mapaExcecoes.set(exc.agendamento_id, exc);
  }

  let passageirosAtivos = 0;
  let volumesAtivos = 0;
  let receitaPrevistaAtiva = 0;
  let custoEstimadoAtivo = 0;

  const itensProcessados = agendamentos.map((ag) => {
    const excecao = mapaExcecoes.get(ag.id) || null;
    const canceladoOuNoShow =
      ag.status === "cancelado" ||
      excecao?.tipo_excecao === "cancelamento_dia" ||
      excecao?.tipo_excecao === "no_show";

    let fatorReceita = canceladoOuNoShow ? 0 : 1;
    let fatorCusto = canceladoOuNoShow ? 0.35 : 1;
    let passageirosContabilizados = canceladoOuNoShow ? 0 : Number(ag.passageiros_qtd || 0);
    let volumesContabilizados = canceladoOuNoShow ? 0 : Number(ag.volumes_qtd || 0);
    let horarioEfetivoIda = excecao?.novo_horario || ag.horario_ida;

    if (!canceladoOuNoShow && excecao?.tipo_excecao === "nao_vai_volta") {
      fatorReceita = 0.6;
      fatorCusto = 0.75;
    } else if (!canceladoOuNoShow && excecao?.tipo_excecao === "nao_vai_ida") {
      passageirosContabilizados = 0;
      fatorReceita = 0.6;
      fatorCusto = 0.75;
    }

    const receitaItem = Number(ag.valor_acordado_brl || 0) * fatorReceita;
    const custoItem = Number(ag.custo_estimado_brl || 0) * fatorCusto;

    passageirosAtivos += passageirosContabilizados;
    volumesAtivos += volumesContabilizados;
    receitaPrevistaAtiva += receitaItem;
    custoEstimadoAtivo += custoItem;

    return {
      ...ag,
      pin_embarque: ag.pin_embarque || "4829",
      status_pagamento: ag.status_pagamento || "pendente",
      excecaoAplicada: excecao,
      horarioEfetivoIda,
      passageirosContabilizados,
      volumesContabilizados,
      receitaAjustadaBrl: Number(receitaItem.toFixed(2)),
      custoAjustadoBrl: Number(custoItem.toFixed(2)),
    };
  });

  const ganhoLiquidoPrevisto = receitaPrevistaAtiva - custoEstimadoAtivo;

  return {
    itensProcessados,
    resumoDia: {
      passageirosAtivos,
      volumesAtivos,
      receitaPrevistaAtiva: Number(receitaPrevistaAtiva.toFixed(2)),
      custoEstimadoAtivo: Number(custoEstimadoAtivo.toFixed(2)),
      ganhoLiquidoPrevisto: Number(ganhoLiquidoPrevisto.toFixed(2)),
    },
  };
}

export function avaliarCampanhaLocal(campanha) {
  const gasto = Number(campanha.gasto_anuncio_brl || 0);
  const cliques = Number(campanha.cliques || 0);
  const contatos = Number(campanha.contatos || 0);
  const fechamentos = Number(campanha.fechamentos || 0);
  const receita = Number(campanha.receita_gerada_brl || 0);

  const cpc = cliques > 0 ? gasto / cliques : 0;
  const cpl = contatos > 0 ? gasto / contatos : 0;
  const cac = fechamentos > 0 ? gasto / fechamentos : 0;
  const taxaConversaoContatoFechamentoPct = contatos > 0 ? (fechamentos / contatos) * 100 : 0;
  const roas = gasto > 0 ? receita / gasto : 0;
  const resultadoLiquidoCampanha = receita - gasto;

  return {
    cpc: Number(cpc.toFixed(2)),
    cpl: Number(cpl.toFixed(2)),
    cac: Number(cac.toFixed(2)),
    taxaConversaoContatoFechamentoPct: Number(taxaConversaoContatoFechamentoPct.toFixed(1)),
    roas: Number(roas.toFixed(2)),
    resultadoLiquidoCampanha: Number(resultadoLiquidoCampanha.toFixed(2)),
  };
}
