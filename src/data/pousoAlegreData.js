export const LOCAIS_SALVOS_PA = [
  {
    id: 'centro',
    nome: 'Centro (Praça Senador José Bento)',
    endereco: 'Praça Sen. José Bento - Centro, Pouso Alegre - MG',
    lat: -22.2297,
    lng: -45.9367,
  },
  {
    id: 'distrito-industrial',
    nome: 'Distrito Industrial',
    endereco: 'Av. Ver. Antônio da Costa Rios - Distrito Industrial, Pouso Alegre - MG',
    lat: -22.2015,
    lng: -45.9102,
  },
  {
    id: 'sao-cristovao',
    nome: 'São Cristóvão',
    endereco: 'Av. Duque de Caxias - São Cristóvão, Pouso Alegre - MG',
    lat: -22.2412,
    lng: -45.9255,
  },
  {
    id: 'fatima',
    nome: 'Bairro Fátima',
    endereco: 'Av. Prefeito Olavo Gomes de Oliveira - Fátima, Pouso Alegre - MG',
    lat: -22.2178,
    lng: -45.9481,
  },
  {
    id: 'rodoviaria',
    nome: 'Rodoviária de Pouso Alegre',
    endereco: 'Av. Dr. João Beraldo - Centro, Pouso Alegre - MG',
    lat: -22.2315,
    lng: -45.9422,
  },
  {
    id: 'hcsl',
    nome: 'Hospital das Clínicas Samuel Libânio',
    endereco: 'Rua Comendador José Garcia, 777 - Centro, Pouso Alegre - MG',
    lat: -22.2264,
    lng: -45.9319,
  },
];

export const CATEGORIAS_VIAGEM = [
  {
    id: 'pop',
    nome: 'RotaPop',
    descricao: 'Econômico e rápido para o dia a dia',
    fator: 1.0,
    tempoEstimado: '4 min',
    destaque: 'Mais pedido',
  },
  {
    id: 'plus',
    nome: 'RotaPlus',
    descricao: 'Carros mais novos e mais espaço',
    fator: 1.25,
    tempoEstimado: '6 min',
    destaque: 'Conforto',
  },
  {
    id: 'moto',
    nome: 'RotaMoto',
    descricao: 'Agilidade para fugir do trânsito',
    fator: 0.65,
    tempoEstimado: '2 min',
    destaque: 'Mais barato',
  },
  {
    id: 'fixa',
    nome: 'RotaFixa Semanal',
    descricao: 'Seg a Sex (ida e volta) com tarifa travada',
    fator: 0.72,
    tempoEstimado: 'Agendado',
    destaque: 'Sem dinâmica',
  },
];

export const INCENTIVOS_MOTORISTA = [
  {
    titulo: 'Taxa justa de apenas 5%',
    texto: 'Fique com 95% de cada corrida ou entrega realizada em Pouso Alegre.',
  },
  {
    titulo: 'Mais certeza nos ganhos',
    texto: 'O valor que aparece na tela antes de aceitar é exatamente o que entra na sua carteira.',
  },
  {
    titulo: 'Proteção anticalote',
    texto: 'Se o passageiro não efetuar o pagamento, o RotaViva garante o repasse após análise.',
  },
  {
    titulo: 'Taxa de cancelamento justa',
    texto: 'Receba 100% da taxa proporcional ao tempo e distância percorridos até o embarque.',
  },
];
