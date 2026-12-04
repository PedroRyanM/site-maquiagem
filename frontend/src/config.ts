/**
 * Dados da loja configuráveis por variável de ambiente (.env), para não deixar
 * informações reais do parceiro fixas no código.
 */
export const STORE = {
  name: (import.meta.env.VITE_STORE_NAME as string | undefined) || 'Loja de Maquiagens',
  /** Só dígitos com DDI: 5562999990000. Vazio esconde o botão de WhatsApp. */
  whatsapp: (import.meta.env.VITE_STORE_WHATSAPP as string | undefined) ?? '',
  instagram: (import.meta.env.VITE_STORE_INSTAGRAM as string | undefined) ?? '',
};
