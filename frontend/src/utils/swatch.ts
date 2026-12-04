/**
 * Tons de maquiagem usados como "amostra" quando o produto não tem foto.
 * A cor é escolhida pelo nome do produto, então é sempre a mesma para ele.
 */
export const SHADES = [
  { name: 'nude claro', hex: '#E9C4B0' },
  { name: 'pêssego', hex: '#F0A98A' },
  { name: 'coral', hex: '#E5735F' },
  { name: 'rosa chá', hex: '#D99A9F' },
  { name: 'rosé', hex: '#C76F86' },
  { name: 'framboesa', hex: '#A3245C' },
  { name: 'vinho', hex: '#6E1D3A' },
  { name: 'vermelho clássico', hex: '#B3202F' },
  { name: 'canela', hex: '#A8664A' },
  { name: 'bronze', hex: '#8C5A3C' },
  { name: 'cacau', hex: '#5A3A2E' },
  { name: 'champanhe', hex: '#E8D2A8' },
  { name: 'dourado', hex: '#B88A3E' },
  { name: 'ameixa', hex: '#5E3A63' },
  { name: 'lilás', hex: '#B79CC4' },
  { name: 'malva', hex: '#9C6B8A' },
] as const;

export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shadeFor(text: string): (typeof SHADES)[number] {
  return SHADES[hashText(text) % SHADES.length]!;
}

/** Tons fixos por categoria, para a paleta da página inicial. */
const CATEGORY_SHADES: Record<string, string> = {
  rosto: '#E9C4B0',
  olhos: '#5E3A63',
  labios: '#A3245C',
  unhas: '#D99A9F',
  'pinceis-e-acessorios': '#B88A3E',
  skincare: '#E8D2A8',
};

export function categoryShade(slug: string): string {
  return CATEGORY_SHADES[slug] ?? shadeFor(slug).hex;
}

/** Texto claro ou escuro sobre a cor, para manter contraste. */
export function readableOn(hex: string): '#2A1630' | '#FFFFFF' {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#2A1630' : '#FFFFFF';
}
