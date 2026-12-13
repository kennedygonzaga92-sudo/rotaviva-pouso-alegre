import { calcularSplitUberWallet } from "./motorRotaViva";

function brl(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function normalizar(texto = "") {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function gerarRespostaIaLocal({
  pergunta,
  modo = "motorista",
  contexto = {},
}) {
  const q = normalizar(pergunta);
  const {
    rota,
    plano,
    simulacao,
    corridaAtiva,
    carteira,
    ganhosHoje = 0,
  } = contexto;

  const nomeRota = rota?.nome || "Sao Cristovao -> Distrito Industrial";
  const precoPlano = Number(plano?.preco_brl || 22);
  const split =
    simulacao?.splitWallet ||
    calcularSplitUberWallet(
      simulacao?.receitaTotal ?? precoPlano,
      simulacao?.custoDetalhado?.custoTotal ?? 12,
      8
    );

  // Mensagem pronta para WhatsApp (embarque, PIN e PIX)
  if (q.includes("whatsapp") || q.includes("mensagem") || q.includes("cobrar") || q.includes("pix")) {
    const cliente = corridaAtiva?.cliente_nome || "cliente";
    const pin = corridaAtiva?.pin_embarque || "4829";
    const valor = brl(corridaAtiva?.valor_acordado_brl ?? simulacao?.receitaTotal ?? precoPlano);
    return [
      `Mensagem pronta para enviar no WhatsApp para ${cliente}:`,
      ``,
      `"Ola ${cliente}! Tudo certo com sua rota RotaViva Pouso Alegre (${nomeRota}). Valor combinado: ${valor}. Na hora do embarque, informe o PIN de seguranca: ${pin}. Se preferir adiantar via PIX, me avise que envio o Copia e Cola na hora!"`,
    ].join("\n");
  }

  // Excecao do dia ("nao vou na volta", "atraso", "no show")
  if (q.includes("volta") || q.includes("atras") || q.includes("excecao") || q.includes("falta")) {
    const valorBase = Number(corridaAtiva?.valor_acordado_brl ?? simulacao?.receitaTotal ?? precoPlano);
    const valorAjustado = brl(valorBase * 0.6);
    return [
      `Leitura operacional de excecao no trecho (${nomeRota}):`,
      `• Quando o passageiro avisa que nao vai na volta ou em um dos trechos, o ajuste padrao de 60% preserva o ganho do deslocamento feito e evita prejuizo seco.`,
      `• Valor de referencia ajustado: ${valorAjustado} (sobre ${brl(valorBase)}).`,
      `• Dica: use o botao "Nao vai na volta" no card da corrida na aba 2 para atualizar o resumo do dia automaticamente.`,
    ].join("\n");
  }

  // Comparativo contra Uber / 99 / economia
  if (q.includes("uber") || q.includes("99") || q.includes("econom") || q.includes("preco") || q.includes("tarifa")) {
    const refUber = brl(simulacao?.referenciaAvulsa ?? precoPlano * 1.35);
    const econPct = simulacao?.economiaClientePct ?? 25;
    const econBrl = brl(simulacao?.economiaReaisCliente ?? precoPlano * 0.35);
    return [
      `Comparativo de tarifa — ${nomeRota} (Pouso Alegre, MG):`,
      `• Estimativa em apps tradicionais (UberX / 99Pop em horario de pico): ~${refUber}.`,
      `• Tarifa travada RotaViva (${plano?.nome || "Plano ativo"}): ${brl(precoPlano)} — sem tarifa dinamica abusiva.`,
      `• Economia estimada para o cliente: ${econPct}% (${econBrl}).`,
    ].join("\n");
  }

  // Lucro, taxa da carteira e meta diaria
  if (q.includes("lucro") || q.includes("ganho") || q.includes("taxa") || q.includes("carteira") || q.includes("meta")) {
    const saldoDisp = brl(carteira?.saldo_disponivel_brl ?? 312.8);
    const meta = brl(carteira?.meta_diaria_brl ?? 250);
    return [
      `Raio-X Financeiro • Carteira RotaViva:`,
      `• Saldo disponivel para PIX imediato: ${saldoDisp} | Acumulado no extrato: ${brl(ganhosHoje)} (Meta diaria: ${meta}).`,
      `• Na simulacao atual (${brl(split.valorBrutoBrl)} bruto): taxa operacional fixa de 8% = -${brl(split.taxaPlataformaBrl)}, repasse na carteira = ${brl(split.repasseCarteiraBrl)} e lucro estimado apos custo operacional = ${brl(split.lucroRealMotoristaBrl)}.`,
      `• Dica para subir a margem: agrupe passageiros ou volumes no mesmo corredor de Pouso Alegre para diluir o custo fixo por km.`,
    ].join("\n");
  }

  // PIN de embarque e seguranca / acompanhamento no mapa
  if (q.includes("pin") || q.includes("mapa") || q.includes("seguranca") || q.includes("rota") || q.includes("onde")) {
    const pin = corridaAtiva?.pin_embarque || "4829";
    return [
      `Acompanhamento de Rota & Seguranca em Pouso Alegre:`,
      `• Corredor ativo: ${nomeRota} (${rota?.distancia_km || 11.5} km estimados).`,
      `• PIN de embarque da corrida em foco: ${pin}. O motorista valida os 4 digitos antes de iniciar a viagem (EM ROTA).`,
      `• Tanto voce quanto o passageiro podem alternar entre "Motorista" e "Passageiro" no topo, acompanhar o trajeto no mapa e clicar em "Abrir no Google Maps ↗" para navegacao GPS curva a curva.`,
    ].join("\n");
  }

  // Resposta padrao contextualizada pelo modo (motorista vs passageiro)
  if (modo === "passageiro") {
    return [
      `Assistente do Passageiro / Lojista • RotaViva Pouso Alegre:`,
      `• Para o corredor "${nomeRota}", a opcao selecionada (${plano?.nome || "Rota"}) sai por ${brl(precoPlano)} com preco combinado sem surpresa de dinamica.`,
      `• Ao confirmar, voce recebe o PIN de 4 digitos para validar o embarque com seguranca e pode acompanhar o deslocamento no mapa ou abrir a rota no Google Maps.`,
      `• Pergunte sobre "preco vs uber", "pin", "pix" ou diga qual trajeto/horario voce precisa em Pouso Alegre.`,
    ].join("\n");
  }

  return [
    `Copiloto do Motorista • RotaViva Pouso Alegre:`,
    `• Corredor em foco: ${nomeRota} | Repasse liquido estimado na carteira: ${brl(split.repasseCarteiraBrl)} (lucro pos-custo: ${brl(split.lucroRealMotoristaBrl)}).`,
    `• Atalhos uteis: pergunte "mensagem whatsapp" para gerar cobranca/PIN pronto, "lucro e meta" para analisar a carteira, "nao vai na volta" para excecoes ou "uber" para comparar tarifas.`,
  ].join("\n");
}

export async function consultarCopilotoIa({ pergunta, modo, contexto, historico = [] }) {
  const apiKey = import.meta.env?.VITE_GEMINI_API_KEY;
  const respostaLocal = gerarRespostaIaLocal({ pergunta, modo, contexto });

  if (!apiKey) {
    return {
      texto: respostaLocal,
      origem: "Motor Contextual RotaViva (Offline-Ready)",
    };
  }

  try {
    const promptSistema = [
      "Voce e a IA oficial do aplicativo RotaViva Pouso Alegre (mobilidade urbana, rotas fixas e entregas locais em Pouso Alegre, MG).",
      "Responda sempre em portugues claro, objetivo e util para motorista, passageiro ou lojista.",
      `Modo atual: ${modo}.`,
      `Contexto atual: corredor=${contexto?.rota?.nome || "Sao Cristovao -> Distrito Industrial"}, tarifa=${contexto?.plano?.preco_brl || 22}, saldoCarteira=${contexto?.carteira?.saldo_disponivel_brl || 312.8}, pinAtivo=${contexto?.corridaAtiva?.pin_embarque || "4829"}.`,
    ].join(" ");

    const contents = [
      ...historico.slice(-4).map((m) => ({
        role: m.autor === "ia" ? "model" : "user",
        parts: [{ text: m.texto }],
      })),
      {
        role: "user",
        parts: [{ text: `${promptSistema}\n\nPergunta: ${pergunta}` }],
      },
    ];

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    if (!resp.ok) {
      return { texto: respostaLocal, origem: "Motor Contextual RotaViva" };
    }

    const data = await resp.json();
    const textoGerado = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!textoGerado) {
      return { texto: respostaLocal, origem: "Motor Contextual RotaViva" };
    }

    return {
      texto: textoGerado,
      origem: "Gemini Flash + Dados RotaViva PA",
    };
  } catch {
    return { texto: respostaLocal, origem: "Motor Contextual RotaViva" };
  }
}
