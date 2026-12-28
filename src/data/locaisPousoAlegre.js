import locaisJson from "./locais.json";

const ZONA_MAP = {
  centro: "central",
  "sao-cristovao": "marco",
  "distrito-industrial": "industrial",
  fatima: "marco",
  "jardim-sao-joao": "sul",
  "jardim-guadalupe": "sul",
  norte: "norte",
  sul: "sul",
};

export const ZONAS_PA = [
  { id: "marco", label: "Principais & Saúde (Ordem Atual)" },
  ...locaisJson.zonas
    .filter((z) => z.id !== "centro")
    .map((z) => ({ id: z.id, label: z.nome })),
];

export const LOCAIS_POUSO_ALEGRE = locaisJson.locais.map((item, i) => ({
  id: item.slug,
  nome: item.nome,
  zona: ZONA_MAP[item.zonaId] ?? item.zonaId,
  ordem: i + 1,
  lat: item.coords?.lat,
  lng: item.coords?.lng,
}));

export const CONFIG_PRECO_ROTA_VIVA = {
  taxaPlataforma: 0.05, // 5%
  descontoConcorrencia: 1.0, // R$ 1,00 mais barato que a referência
  tarifaBase: 5.0,
  precoPorKm: 1.65,
  precoPorMinuto: 0.25,
  tarifaMinima: 7.5,
  multiplicadorZona: {
    marco: 1.0,
    central: 1.0,
    norte: 1.05,
    sul: 1.05,
    leste: 1.08,
    oeste: 1.08,
    industrial: 1.15,
    rural: 1.25,
  },
};

export function calcularPrecoRotaViva({
  distanciaKm = 0,
  duracaoMin = 0,
  zonaDestino = "central",
  precoConcorrenciaRef = null,
}) {
  const cfg = CONFIG_PRECO_ROTA_VIVA;
  const multZona = cfg.multiplicadorZona[zonaDestino] ?? 1.0;

  const bruto =
    (cfg.tarifaBase + distanciaKm * cfg.precoPorKm + duracaoMin * cfg.precoPorMinuto) *
    multZona;

  let precoFinal = Math.max(cfg.tarifaMinima, bruto);

  if (typeof precoConcorrenciaRef === "number" && precoConcorrenciaRef > 0) {
    const tetoCompetitivo = Math.max(
      cfg.tarifaMinima,
      precoConcorrenciaRef - cfg.descontoConcorrencia
    );
    precoFinal = Math.min(precoFinal, tetoCompetitivo);
  }

  precoFinal = Number(precoFinal.toFixed(2));
  const taxaPlataformaValor = Number((precoFinal * cfg.taxaPlataforma).toFixed(2));
  const repasseParceiro = Number((precoFinal - taxaPlataformaValor).toFixed(2));

  return {
    precoFinal,
    taxaPercentual: cfg.taxaPlataforma * 100,
    taxaPlataformaValor,
    repasseParceiro,
    multiplicadorZona: multZona,
  };
}
