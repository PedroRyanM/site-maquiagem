import { shadeFor } from '../utils/swatch';

interface SwatchProps {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  muted?: boolean;
}

/**
 * Amostra de cor redonda, como um "pan" de sombra.
 * Mostra a foto do produto quando existe; senão, um tom de maquiagem fixo para aquele produto.
 */
export function Swatch({ name, imageUrl, size = 'md', muted = false }: SwatchProps) {
  const shade = shadeFor(name);
  return (
    <span
      className={`swatch swatch--${size}${muted ? ' swatch--muted' : ''}`}
      style={{ '--shade': shade.hex } as React.CSSProperties}
      role="img"
      aria-label={imageUrl ? name : `Amostra ${shade.name}`}
    >
      {imageUrl ? <img src={imageUrl} alt="" loading="lazy" /> : null}
    </span>
  );
}
