/** Icons and colours of the categories. The keys must match `categoryLooks.ts` in the API. */

/** key -> [label (also what the search matches), SVG path on a 24x24 grid] */
export const ICONS: Record<string, [string, string]> = {
  cart: ["Mercado", "M3 4h2l2.5 11h10L20 7H6 M9 19h.01 M17 19h.01"],
  bag: ["Compras", "M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2"],
  apple: ["Feira", "M12 7c-2-2-7-1-7 4s4 10 7 9c3 1 7-4 7-9s-5-6-7-4z M12 7c0-2 1-4 3-4"],
  fish: ["Peixe", "M3 12c3-6 11-6 14 0-3 6-11 6-14 0z M17 12l4-4v8z M8 11h.01"],
  utensils: ["Restaurante", "M5 3v5a2 2 0 0 0 4 0V3 M7 3v18 M17 3c-2 2-3 6-2 9h3 M18 3v18"],
  coffee: ["Café", "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z M16 11h2a2 2 0 0 1 0 4h-2 M8 3v3 M12 3v3"],
  beer: ["Bebidas", "M6 8h9v12H6z M15 11h3v6h-3 M6 8a3 3 0 0 1 3-4 3 3 0 0 1 5 1 2 2 0 0 1 1 3"],
  pizza: ["Pizza e lanches", "M3 6c6-3 12-3 18 0l-9 15z M9 10h.01 M14 9h.01 M12 14h.01"],
  cake: ["Doces", "M4 12h16v8H4z M4 16c3 2 5-2 8 0s5-2 8 0 M12 12V8 M12 5h.01"],
  car: ["Carro", "M5 17h14v-5l-2-5H7l-2 5z M5 12h14 M8 17v2 M16 17v2"],
  fuel: ["Combustível", "M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15z M4 20h11 M5 10h9 M14 8h3l2 2v7a1.5 1.5 0 0 1-3 0v-3h-2"],
  bus: ["Ônibus e metrô", "M6 4h12v13H6z M6 11h12 M8 20v-3 M16 20v-3 M9 14h.01 M15 14h.01"],
  bike: ["Bicicleta", "M6 17a3 3 0 1 0 0-.01 M18 17a3 3 0 1 0 0-.01 M6 17l4-8h6l2 8 M10 9l3 8H6 M14 6h3"],
  plane: ["Avião", "M3 13l18-9-6 17-3-7z M12 14l9-10"],
  luggage: ["Viagem", "M6 8h12v12H6z M9 8V4h6v4 M9 12v4 M15 12v4"],
  bed: ["Hospedagem", "M3 6v13 M3 15h18v4 M21 15v-4a3 3 0 0 0-3-3h-7v7 M7 12h.01"],
  home: ["Casa", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"],
  bulb: ["Energia", "M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11z"],
  water: ["Água", "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"],
  fire: ["Gás", "M12 3c1 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 2 2 0-3 0-5 1-7z"],
  wifi: ["Internet", "M4 9c5-5 11-5 16 0 M7 13c3-3 7-3 10 0 M10 16c1-1 3-1 4 0 M12 20h.01"],
  tv: ["TV", "M3 6h18v12H3z M8 21h8 M8 3l4 3 4-3"],
  sofa: ["Móveis", "M5 11V7h14v4 M3 11h3v4h12v-4h3v7H3z M5 18v2 M19 18v2"],
  services: ["Manutenção", "M14 6a4 4 0 0 0 5 5l-8 8a2.8 2.8 0 0 1-4-4l8-8z M14 6a4 4 0 0 1 5-3l-3 3 2 2 3-3a4 4 0 0 1-2 6"],
  phone: ["Celular", "M7 3h10v18H7z M11 18h2"],
  play: ["Streaming", "M3 5h18v12H3z M10 8l5 3-5 3z M8 21h8"],
  game: ["Jogos", "M8 7h8a5 5 0 0 1 4 8l-1 3-4-3H9l-4 3-1-3a5 5 0 0 1 4-8z M8 10v3 M6.5 11.5h3 M16 11h.01"],
  music: ["Música", "M9 18V5l11-2v13 M9 18a3 2.5 0 1 1-.01 0 M20 16a3 2.5 0 1 1-.01 0"],
  book: ["Livros", "M5 4h13v16H7a2 2 0 0 1-2-2z M5 18a2 2 0 0 1 2-2h11"],
  education: ["Educação", "M3 9l9-5 9 5-9 5z M7 12v5c3 2 7 2 10 0v-5 M21 9v6"],
  health: ["Saúde", "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"],
  pill: ["Farmácia", "M5 14l9-9a3.5 3.5 0 0 1 5 5l-9 9a3.5 3.5 0 0 1-5-5z M9.5 9.5l5 5"],
  dumbbell: ["Academia", "M3 10v4 M6 7v10 M18 7v10 M21 10v4 M6 12h12"],
  heart: ["Cuidados", "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"],
  scissors: ["Beleza", "M6 7a2.5 2.5 0 1 0 0-.01 M6 17a2.5 2.5 0 1 0 0-.01 M8 8l12 10 M8 16l12-10"],
  shirt: ["Roupas", "M8 4l4 2 4-2 5 4-3 4-1-1v9H7v-9l-1 1-3-4z"],
  pet: ["Pet", "M12 12c-3 0-6 4-5 6s3 1 5 1 4 1 5-1-2-6-5-6z M6 10h.01 M9 6h.01 M15 6h.01 M18 10h.01"],
  baby: ["Crianças", "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16 M9 11h.01 M15 11h.01 M9 15c2 2 4 2 6 0 M11 4c0 2 2 3 3 1"],
  gift: ["Presente", "M4 11h16v9H4z M3 7h18v4H3z M12 7v13 M12 7C7 7 7 3 9 3s3 4 3 4 1-4 3-4 2 4-3 4"],
  shield: ["Seguro", "M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z"],
  globe: ["Internacional", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18"],
  money: ["Dinheiro", "M3 7h18v10H3z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4"],
  card: ["Cartão", "M3 6h18v12H3z M3 10h18 M6 15h4"],
  bank: ["Banco", "M3 9l9-5 9 5z M5 10v7 M10 10v7 M14 10v7 M19 10v7 M3 20h18"],
  receipt: ["Contas e impostos", "M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6"],
  piggy: ["Poupança", "M5 13a6 5 0 0 1 6-5h3l4-2v4l2 2v3h-2l-2 3v2h-3v-2h-3v2H7v-3a5 5 0 0 1-2-4z M16 12h.01"],
  chart: ["Investimentos", "M4 4v16h16 M8 15l3-4 3 2 5-7"],
  transfer: ["Transferência", "M6 8h12l-3-3 M18 16H6l3 3"],
  star: ["Favorito", "M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.1L12 17l-5.6 3 1.2-6.1L3 9.6l6.3-.8z"],
  tag: ["Outros", "M4 4h8l8 8-8 8-8-8z M8.5 8.5h.01"],
};

/** key -> [label, background]; all dark enough for a white icon, in light and dark themes. */
export const COLORS: Record<string, [string, string]> = {
  amber: ["âmbar", "#a86f1f"],
  orange: ["laranja", "#c2541b"],
  red: ["vermelho", "#b3261e"],
  pink: ["rosa", "#b0436b"],
  purple: ["roxo", "#6a3fa0"],
  violet: ["violeta", "#7152b3"],
  blue: ["azul", "#2f6aa8"],
  teal: ["verde-água", "#2f7d6d"],
  green: ["verde", "#2e7a4c"],
  slate: ["cinza", "#6f6877"],
};

export interface Look {
  icon: string | null;
  color: string | null;
}

const iconKey = (key: string | null | undefined) => (key && ICONS[key] ? key : "tag");
const colorKey = (key: string | null | undefined) => (key && COLORS[key] ? key : "slate");

export const colorOf = (key: string | null | undefined): string => COLORS[colorKey(key)][1];

export function Glyph({ icon, size = 18 }: { icon: string | null | undefined; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[iconKey(icon)][1]} />
    </svg>
  );
}

/** The coloured square with the category's icon. Without a category it shows a neutral tag. */
export function CategoryIcon({ category, size = 28 }: { category: Look | null | undefined; size?: number }) {
  return (
    <span
      className="category-icon"
      data-icon={iconKey(category?.icon)}
      data-color={colorKey(category?.color)}
      style={{ width: size, height: size, background: colorOf(category?.color) }}
    >
      <Glyph icon={category?.icon} size={Math.round(size * 0.64)} />
    </span>
  );
}
