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
  const referenciaAvulsa = Number(plano?.referencia_corrida_avulsa_brl ?? precoBasePlano * 1.25);

  const receitaTotal =
    receitaTotalPrevistaBrl !== null
      ? Number(receitaTotalPrevistaBrl)
      : plano?.tipo_servico === "entrega"
      ? precoBasePlano * Math.max(1, Number(volumesAgendados))
      : precoBasePlano * Math.max(1, Number(ocupacaoPassageiros));

  const lucroLiquidoEstimado = receitaTotal - custoDetalhado.custoTotal;
  const margemRealPct = receitaTotal > 0 ? (lucroLiquidoEstimado / receitaTotal) * 100 : 0;

  const economiaClientePct =
    referenciaAvulsa > 0
      ? Math.max(0, ((referenciaAvulsa - precoBasePlano) / referenciaAvulsa) * 100)
      : 0;

  const dentroDaMargemMinima = margemRealPct >= margemMinimaPct && lucroLiquidoEstimado > 0;

  return {
    custoDetalhado,
    custoRateadoPorUnidade: Number(custoRateadoPorUnidade.toFixed(2)),
    receitaTotal: Number(receitaTotal.toFixed(2)),
    lucroLiquidoEstimado: Number(lucroLiquidoEstimado.toFixed(2)),
    margemRealPct: Number(margemRealPct.toFixed(1)),
    margemMinimaPct,
    economiaClientePct: Number(economiaClientePct.toFixed(1)),
    excedeCapacidadePassageiros: Number(ocupacaoPassageiros) > capPass,
    excedeCapacidadeVolumes: Number(volumesAgendados) > capVol,
    dentroDaMargemMinima,
    recomendacao: dentroDaMargemMinima
      ? "Aprovado: operacao com vantagem para o cliente e margem saudavel."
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
