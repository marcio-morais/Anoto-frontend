// Jokes shown while the chat answer is on its way. They are picked from the words of the question, on the
// device: they say nothing about what the AI is actually doing.

const GENERAL = [
  "Revirando as notinhas…",
  "Contando as moedinhas…",
  "Interrogando o porquinho…",
  "Somando os cafezinhos…",
  "Folheando o caderninho…",
  "Desamassando os recibos…",
  "Fazendo conta nos dedos…",
  "Olhando embaixo do sofá…",
  "Apontando o lápis…",
  "Perguntando ao boleto…",
  "Respirando fundo antes de somar…",
];

/** Matched against the question without accents, always at the start of a word. */
const TOPICS: { words: RegExp; phrases: string[] }[] = [
  {
    words: /\b(mercado|supermercado|atacad|hortifruti)/,
    phrases: ["Percorrendo os corredores do mercado…", "Conferindo o preço do café…", "Pesando o carrinho…", "Procurando a promoção que não era promoção…"],
  },
  {
    words: /\b(parcela|parcelad|prestac)/,
    phrases: ["Negociando com as parcelas…", "Contando quantas ainda faltam…", "Olhando o futuro da fatura…"],
  },
  {
    words: /\b(restaurante|delivery|lanche|pizza|comida|almoc|jantar|cafe\b)/,
    phrases: ["Julgando o delivery em silêncio…", "Recontando as pizzas…", "Lendo a conta com a taxa de serviço…"],
  },
  {
    words: /\b(carro|combustivel|gasolina|posto|transporte|corrida|estacionamento)/,
    phrases: ["Olhando o ponteiro do tanque…", "Somando as corridas…", "Procurando o tíquete do estacionamento…"],
  },
  {
    words: /\b(salario|entrada|receb|ganh)/,
    phrases: ["Procurando onde foi parar o salário…", "Recontando o que entrou…", "Comemorando cada depósito…"],
  },
  {
    words: /\b(maior|mais caro)/,
    phrases: ["Pesando as compras uma por uma…", "Montando o pódio dos gastos…", "Chamando os pesos pesados…"],
  },
  {
    words: /\b(mudou|diferente|anterior|comparad|comparac|aument|diminu)/,
    phrases: ["Colocando os meses lado a lado…", "Jogando o jogo dos sete erros na fatura…", "Interrogando o mês passado…"],
  },
  {
    words: /\b(farmacia|saude|medic|remedio)/,
    phrases: ["Lendo a bula da fatura…", "Medindo a pressão do orçamento…", "Contando os comprimidos…"],
  },
  {
    words: /\b(casa\b|moradia|aluguel|luz\b|agua\b|energia|condominio|internet)/,
    phrases: ["Conferindo as contas da casa…", "Apagando as luzes esquecidas…", "Procurando o boleto na gaveta…"],
  },
  {
    words: /\b(escola|educac|curso|faculdade)/,
    phrases: ["Revisando o boletim das despesas…", "Fazendo o dever de casa…", "Copiando os números do quadro…"],
  },
  {
    words: /\b(pet\b|cachorro|gato\b)/,
    phrases: ["Consultando o bichinho…", "Seguindo as pegadas do dinheiro…", "Farejando a ração…"],
  },
];

const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** The jokes for a question: those of the topics it mentions, or the general ones. */
export function phrasesFor(question: string): string[] {
  const text = plain(question);
  const found = TOPICS.filter((t) => t.words.test(text)).flatMap((t) => t.phrases);
  return found.length > 0 ? found : GENERAL;
}
