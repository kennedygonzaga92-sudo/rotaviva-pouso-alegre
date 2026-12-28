export const ZONAS_PA = [
  { id: "marco", label: "Principais & Saúde (Ordem Atual)" },
  { id: "central", label: "Região Central" },
  { id: "norte", label: "Zona Norte" },
  { id: "sul", label: "Zona Sul" },
  { id: "leste", label: "Zona Leste" },
  { id: "oeste", label: "Zona Oeste" },
  { id: "industrial", label: "Polos Industriais & Rodovias" },
  { id: "rural", label: "Bairros Rurais & Distritos" },
];

export const LOCAIS_POUSO_ALEGRE = [
  { id: "centro-praca", nome: "Centro (Praça Senador José Bento)", zona: "marco", ordem: 1, lat: -22.2305, lng: -45.9364 },
  { id: "distrito-industrial", nome: "Distrito Industrial", zona: "marco", ordem: 2, lat: -22.256, lng: -45.908 },
  { id: "sao-cristovao", nome: "São Cristóvão", zona: "marco", ordem: 3, lat: -22.218, lng: -45.928 },
  { id: "fatima", nome: "Bairro Fátima", zona: "marco", ordem: 4, lat: -22.237, lng: -45.939 },
  { id: "rodoviaria", nome: "Rodoviária de Pouso Alegre", zona: "marco", ordem: 5, lat: -22.2258, lng: -45.9438 },
  { id: "hcsl", nome: "Hospital das Clínicas Samuel Libânio", zona: "marco", ordem: 6, lat: -22.2279, lng: -45.9329 },

  { id: "centro", nome: "Centro", zona: "central" },
  { id: "sao-geraldo", nome: "São Geraldo", zona: "central" },
  { id: "santa-clara", nome: "Santa Clara", zona: "central" },
  { id: "nossa-senhora-aparecida", nome: "Nossa Senhora Aparecida", zona: "central" },
  { id: "ijoa", nome: "IJÓA", zona: "central" },

  { id: "jardim-paraiso", nome: "Jardim Paraíso", zona: "norte" },
  { id: "morumbi", nome: "Morumbi", zona: "norte" },
  { id: "vergani", nome: "Jardim Vergani", zona: "norte" },
  { id: "cidade-jardim", nome: "Cidade Jardim", zona: "norte" },
  { id: "santa-edwiges", nome: "Santa Edwiges", zona: "norte" },

  { id: "sao-joao", nome: "Jardim São João", zona: "sul" },
  { id: "jardim-guadalupe", nome: "Jardim Guadalupe", zona: "sul" },
  { id: "inhacidade", nome: "Inhacidade", zona: "sul" },
  { id: "boa-vista", nome: "Boa Vista", zona: "sul" },

  { id: "aeroporto", nome: "Jardim Aeroporto", zona: "leste" },
  { id: "vila-rica", nome: "Vila Rica", zona: "leste" },
  { id: "ouro-verde", nome: "Ouro Verde", zona: "leste" },

  { id: "medicilandia", nome: "Medicilândia", zona: "oeste" },
  { id: "pimenta", nome: "Pimenta", zona: "oeste" },
  { id: "novo-horizonte", nome: "Novo Horizonte", zona: "oeste" },

  { id: "br-459", nome: "Rodovia BR-459", zona: "industrial" },
  { id: "fernao-dias", nome: "Rodovia Fernão Dias (BR-381)", zona: "industrial" },
  { id: "polo-logistico", nome: "Polo Logístico / Galpões", zona: "industrial" },

  { id: "caique", nome: "Caique", zona: "rural" },
  { id: "pantano", nome: "Pântano", zona: "rural" },
  { id: "sao-jose-do-pantano", nome: "São José do Pântano", zona: "rural" },
];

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
