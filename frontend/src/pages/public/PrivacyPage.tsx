import { STORE } from '../../config';

/** Aviso de privacidade (LGPD – Lei 13.709/2018) exibido para quem compra pela vitrine. */
export function PrivacyPage() {
  return (
    <article className="prose">
      <h1>Aviso de privacidade</h1>
      <p>
        Este aviso explica como {STORE.name} usa os dados que você informa ao fazer um pedido pelo
        site.
      </p>

      <h2>Quais dados coletamos</h2>
      <p>
        Nome, telefone (WhatsApp) e, se você quiser, e-mail. Também guardamos os produtos do pedido,
        a forma de pagamento escolhida e a data em que você aceitou este aviso. Não pedimos CPF,
        endereço completo nem dados de cartão pelo site.
      </p>

      <h2>Para que usamos</h2>
      <p>
        Somente para confirmar o pedido, combinar a entrega e o pagamento e manter o histórico de
        vendas da loja. Não enviamos propaganda sem a sua autorização.
      </p>

      <h2>Com quem compartilhamos</h2>
      <p>
        Com ninguém. Os dados ficam em um banco de dados protegido por senha, acessado apenas pela
        equipe da loja.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto forem necessários para o atendimento e para os registros de venda. Quando você pede
        a exclusão, apagamos seu nome, telefone e e-mail; o pedido continua nos relatórios, mas sem
        identificar você.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir para ver, corrigir ou excluir seus dados a qualquer momento
        {STORE.whatsapp ? (
          <>
            {' '}
            pelo{' '}
            <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">
              WhatsApp da loja
            </a>
          </>
        ) : (
          ' falando com a loja pelo mesmo canal em que confirmou seu pedido'
        )}
        .
      </p>
    </article>
  );
}
