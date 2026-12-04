import { shadeFor } from '../utils/swatch';

interface SwatchProps {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  muted?: boolean;
}

/**
 * Imagem do produto.
 * - Com foto: quadro vertical (4:5) de cantos arredondados, sem cortar produtos altos.
 * - Sem foto: amostra de cor redonda, como um "pan" de sombra, com um tom fixo por produto.
 */
export function Swatch({ name, imageUrl, size = 'md', muted = false }: SwatchProps) {
  if (imageUrl) {
    return (
      <span className={`photo photo--${size}${muted ? ' photo--muted' : ''}`}>
        <img src={imageUrl} alt={name} loading="lazy" decoding="async" />
      </span>
    );
  }
  const shade = shadeFor(name);
  return (
    <span
      className={`swatch swatch--${size}${muted ? ' swatch--muted' : ''}`}
      style={{ '--shade': shade.hex } as React.CSSProperties}
      role="img"
      aria-label={`Amostra ${shade.name}`}
    />
  );
}
