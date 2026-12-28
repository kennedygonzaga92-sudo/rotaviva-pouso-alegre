import fs from 'node:fs/promises';
import path from 'node:path';

const ZONAS = [
  { id: 'centro', nome: 'Centro' },
  { id: 'sao-cristovao', nome: 'São Cristóvão' },
  { id: 'distrito-industrial', nome: 'Distrito Industrial' },
  { id: 'fatima', nome: 'Fátima' },
  { id: 'jardim-sao-joao', nome: 'Jardim São João' },
  { id: 'jardim-guadalupe', nome: 'Jardim Guadalupe' },
  { id: 'norte', nome: 'Zona Norte' },
  { id: 'sul', nome: 'Zona Sul' },
];

const LOCAIS_BASE = [
  {
    slug: 'centro-praca',
    nome: 'Praça Senador José Bento',
    zonaId: 'centro',
    lat: -22.2301,
    lng: -45.9364,
    tipo: 'referencia',
  },
  {
    slug: 'sao-cristovao-corredor',
    nome: 'Corredor São Cristóvão',
    zonaId: 'sao-cristovao',
    lat: -22.224,
    lng: -45.948,
    tipo: 'corredor',
  },
  {
    slug: 'distrito-industrial-acesso',
    nome: 'Acesso Distrito Industrial',
    zonaId: 'distrito-industrial',
    lat: -22.265,
    lng: -45.915,
    tipo: 'rota',
  },
];

const slugify = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function montarPayload() {
  const zonasIds = new Set(ZONAS.map((z) => z.id));
  const vistos = new Set();

  const locais = LOCAIS_BASE.map((item) => {
    const slug = slugify(item.slug || item.nome);
    if (vistos.has(slug)) throw new Error(`Slug duplicado: ${slug}`);
    vistos.add(slug);

    if (!zonasIds.has(item.zonaId)) {
      throw new Error(`zonaId inexistente em "${slug}": ${item.zonaId}`);
    }

    return {
      slug,
      nome: item.nome.trim(),
      zonaId: item.zonaId,
      coords: { lat: item.lat, lng: item.lng },
      tipo: item.tipo ?? 'ponto',
    };
  });

  locais.sort((a, b) => a.slug.localeCompare(b.slug));

  return {
    atualizadoEm: new Date().toISOString().slice(0, 10),
    zonas: ZONAS,
    locais,
  };
}

const saida = path.resolve('src/data/locais.json');
const payload = montarPayload();
await fs.mkdir(path.dirname(saida), { recursive: true });
await fs.writeFile(saida, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`OK: ${payload.zonas.length} zonas, ${payload.locais.length} locais.`);
