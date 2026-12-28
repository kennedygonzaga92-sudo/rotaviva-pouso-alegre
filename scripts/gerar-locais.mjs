import fs from "fs";
const zonas = [
  { id: "marco", label: "Principais & Saúde (Ordem Atual)" },
  { id: "central", label: "Região Central" },
  { id: "norte", label: "Zona Norte" },
  { id: "sul", label: "Zona Sul" },
  { id: "leste", label: "Zona Leste" },
  { id: "oeste", label: "Zona Oeste" },
  { id: "industrial", label: "Polos Industriais & Rodovias" },
  { id: "rural", label: "Bairros Rurais & Distritos" },
];
const locais = [
const locais = [
  { id: "centro-praca", nome: "Centro (Praça Senador José Bento)", zona: "marco", ordem: 1, lat: -22.2305, lng: -45.9364 },

const locais = [
  { id: "centro-praca", nome: "Centro (Praça Senador José Bento)", zona: "marco", ordem: 1, lat: -22.2305, lng: -45.9364 },

const locais = [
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
const locais = [
const locais = [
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
  { id: "jardim-sao-joao", nome: "Jardim São João", zona: "sul" },
  { id: "jardim-guadalupe", nome: "Jardim Guadalupe", zona: "sul" },
  { id: "sao-jose", nome: "São José", zona: "sul" },
  { id: "boa-vista", nome: "Boa Vista", zona: "sul" },
  { id: "polisul", nome: "Polisul", zona: "sul" },
  { id: "jardim-andradas", nome: "Jardim Andradas", zona: "leste" },
  { id: "vila-rica", nome: "Vila Rica", zona: "leste" },
  { id: "sao-judas-tadeu", nome: "São Judas Tadeu", zona: "oeste" },
  { id: "jardim-america", nome: "Jardim América", zona: "oeste" },
  { id: "br-381", nome: "Acesso Fernão Dias (BR-381)", zona: "industrial" },
  { id: "mg-290", nome: "Acesso MG-290", zona: "industrial" },
  { id: "algodao", nome: "Algodão", zona: "rural" },
  { id: "pantano", nome: "Pântano", zona: "rural" },
];
const out = `export const ZONAS_PA = ${JSON.stringify(zonas, null, 2)};\n\nexport const LOCAIS_POUSO_ALEGRE = ${JSON.stringify(locais, null, 2)};\n`;
fs.writeFileSync("src/data/locaisPousoAlegre.js", out, "utf8");
console.log("OK:", locais.length);
