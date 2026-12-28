import fs from "fs";
import path from "path";

const zonas = [
  { id: "marco", label: "Principais & Saúde (Ordem Atual)" },
  { id: "central", label: "Região Central" },
  { id: "norte", label: "Zona Norte" },
  { id: "sul", label: "Zona Sul" },
  { id: "leste", label: "Zona Leste" },
  { id: "oeste", label: "Zona Oeste" },
  { id: "industrial", label: "Polos Industriais & Rodovias" },
  { id: "rural", label: "Bairros Rurais & Distritos" }
];

const locais = [
  {
    id: "centro-praca",
    nome: "Centro (Praça Senador José Bento)",
    zona: "marco",
    ordem: 1,
    lat: -22.2305,
    lng: -45.9364,
  },
];

const outPath = path.resolve("src/data/locais.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify({ zonas, locais }, null, 2) + "\n", "utf8");
console.log(`Gerado ${outPath} com ${locais.length} local(is).`);
