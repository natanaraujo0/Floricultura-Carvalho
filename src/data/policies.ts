import { STORE_INFO } from './publicConfig.ts';

export const POLICY_COMPANY = {
  tradeName: STORE_INFO.name,
  legalName: '66.232.583 ANA DAUREA BARROS DE ARAUJO',
  cnpj: '66.232.583/0001-94',
  address: 'Rua Luís Gonzaga dos Santos, 702, Pajuçara, Maracanaú – CE',
  postalCode: '61932-600',
  email: 'floriculturacarvalho1@gmail.com',
};

const cdc = { label: 'Código de Defesa do Consumidor', href: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm' };
const ecommerce = { label: 'Decreto do Comércio Eletrônico', href: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm' };

export const POLICY_LINKS = [
  { id: 'privacy', hash: '#politica-de-privacidade', label: 'Política de Privacidade' },
  { id: 'terms', hash: '#termos-de-uso', label: 'Termos de Uso' },
  { id: 'delivery', hash: '#entrega-e-retirada', label: 'Entrega e Retirada' },
  { id: 'returns', hash: '#trocas-e-cancelamentos', label: 'Trocas e Cancelamentos' },
  { id: 'cookies', hash: '#politica-de-cookies', label: 'Cookies e Armazenamento Local' },
] as const;

export type PolicyDocType = typeof POLICY_LINKS[number]['id'];

interface PolicyDoc {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
  sources: { label: string; href: string }[];
}

export const POLICY_COPY: Record<PolicyDocType, PolicyDoc> = {
  privacy: {
    title: 'Política de Privacidade',
    subtitle: 'Dados pessoais na vitrine e no atendimento',
    sections: [
      { heading: 'Catálogo e dados no navegador', body: 'Você pode consultar o catálogo sem criar uma conta. A sacola, as personalizações, as mensagens dos cartões, os favoritos e o fechamento do aviso de privacidade ficam no armazenamento do navegador. O nome opcional digitado na sacola fica em memória enquanto a página está aberta.' },
      { heading: 'Atendimento e pedido', body: 'Ao abrir a finalização, o resumo é encaminhado ao WhatsApp para que você possa revisá-lo antes de enviar. O resumo inclui produtos, valores, forma de recebimento e, quando preenchidos, o nome e a mensagem do cartão. No atendimento, a conversa pode incluir seu número de telefone e os dados que você fornecer para confirmar, preparar ou acompanhar a encomenda. Inclua no cartão apenas a mensagem que deseja enviar ao destinatário.' },
      { heading: 'Finalidades e bases legais', body: 'Os dados necessários ao atendimento do seu pedido podem ser tratados para providências pré-contratuais a seu pedido e para execução da compra. Registros exigidos por lei podem ser mantidos para cumprir obrigações legais. O tratamento deve se limitar aos dados necessários para cada finalidade, nos termos da LGPD.' },
      { heading: 'Serviços utilizados', body: 'A Vercel hospeda o site em produção, o Supabase fornece o catálogo e pode servir fotos, e o Google Fonts fornece as fontes. O Gmail é usado para o contato por e-mail. Esses serviços recebem dados técnicos da requisição, como o endereço IP. O resumo da sacola é encaminhado ao WhatsApp ao abrir a finalização. O banco do catálogo guarda os dados dos produtos. Se escolher Uber Flash, você fornece os dados necessários à Uber ao contratar a corrida.' },
      { heading: 'Tratamento fora do Brasil', body: 'Serviços de hospedagem, catálogo, fontes, e-mail e mensagens usam infraestrutura que pode tratar dados fora do Brasil. O WhatsApp informa que usa infraestrutura global, inclusive nos Estados Unidos. Se você contratar o Uber Flash, o tratamento pela Uber segue o aviso de privacidade desse serviço.' },
      { heading: 'Retenção e seus direitos', body: 'Dados do navegador podem ser apagados nas configurações do site no seu dispositivo. Os dados são mantidos pelo período necessário às finalidades informadas e ao cumprimento das obrigações legais. Você pode solicitar confirmação de tratamento, acesso, correção, informações sobre compartilhamento e, quando aplicável, eliminação, bloqueio ou portabilidade. Também pode apresentar petição à ANPD. Para exercer seus direitos ou tirar dúvidas sobre privacidade, use o WhatsApp oficial no rodapé ou o e-mail indicado na identificação da empresa.' },
    ],
    sources: [
      { label: 'Lei Geral de Proteção de Dados', href: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm' },
      { label: 'Privacidade do WhatsApp', href: 'https://www.whatsapp.com/legal/privacy-policy/?lang=pt_br' },
      { label: 'Privacidade da Uber', href: 'https://www.uber.com/global/pt-br/privacy-notice-riders-order-recipients/' },
    ],
  },
  terms: {
    title: 'Termos de Uso',
    subtitle: 'Como consultar o catálogo e fazer um pedido',
    sections: [
      { heading: 'Catálogo e personalização', body: 'A loja oferece flores naturais, cestas, chocolates, pelúcias e presentes com as opções descritas em cada produto. Flores naturais podem apresentar pequenas diferenças de tonalidade e formato. Consulte a descrição e revise as cores, quantidades e mensagens selecionadas. Alterações na composição que mudem o que foi ofertado precisam ser combinadas com o cliente.' },
      { heading: 'Preço e confirmação', body: 'A sacola organiza os itens e apresenta o subtotal em reais. Revise as escolhas antes de abrir o WhatsApp. O envio da mensagem inicia o atendimento. O pedido é confirmado após a confirmação do pagamento. Antes de concluir a compra, confira com a loja a disponibilidade, o preço total, as condições de pagamento, a forma e o prazo de recebimento e quaisquer despesas adicionais. A oferta vincula o fornecedor nos termos do Código de Defesa do Consumidor.' },
      { heading: 'Recebimento e pós-venda', body: 'A loja oferece retirada no endereço indicado e recebimento por Uber Flash solicitado e pago pelo cliente. As condições de recebimento e os direitos de pós-venda estão nas políticas de Entrega e Retirada e de Trocas e Cancelamentos, disponíveis no rodapé.' },
    ],
    sources: [cdc, ecommerce],
  },
  delivery: {
    title: 'Política de Entrega e Retirada',
    subtitle: 'Retirada na loja ou Uber Flash contratado pelo cliente',
    sections: [
      { heading: 'Antes de sair ou solicitar a corrida', body: 'Confira pelo WhatsApp a disponibilidade e a modalidade de recebimento. O prazo de preparo é combinado no atendimento pelo WhatsApp. Aguarde a confirmação de que o pedido está pronto antes de ir à loja ou pedir a corrida.' },
      { heading: 'Retirada na loja', body: 'A retirada é feita em ' + POLICY_COMPANY.address + ', CEP ' + POLICY_COMPANY.postalCode + '. Confirme no atendimento o dia e o horário combinados. Outra pessoa pode retirar a encomenda mediante autorização do cliente.' },
      { heading: 'Uber Flash', body: 'O cliente solicita e paga a corrida diretamente ao Uber Flash após a confirmação da loja. O preço da corrida é informado pelo serviço contratado e fica fora do subtotal da sacola. Confira os endereços e as instruções de retirada antes de solicitar o transporte. Atrasos e remarcações são tratados com a loja pelo WhatsApp, respeitados os direitos do consumidor. Em caso de dificuldade na coleta, avaria ou divergência, entre em contato com a loja pelo mesmo canal.' },
    ],
    sources: [cdc, ecommerce],
  },
  returns: {
    title: 'Política de Trocas e Cancelamentos',
    subtitle: 'Direito de arrependimento e atendimento pós-venda',
    sections: [
      { heading: 'Como solicitar', body: 'Solicite cancelamento ou devolução pelo WhatsApp oficial indicado no rodapé. Informe qual é o pedido e o que deseja solicitar. Para relatar um problema, descreva o ocorrido. Fotos podem ajudar na avaliação, quando disponíveis.' },
      { heading: 'Arrependimento em compras à distância', body: 'Nos termos do art. 49 do Código de Defesa do Consumidor, o consumidor pode desistir da compra contratada fora do estabelecimento em até sete dias, contados da assinatura ou do recebimento, conforme o caso. Quando exercido esse direito, os valores pagos são devolvidos de imediato, monetariamente atualizados, conforme a lei. O uso de retirada em loja não muda, por si só, o local ou a forma em que a compra foi contratada.' },
      { heading: 'Estornos', body: 'O estorno segue a legislação aplicável e o meio de pagamento utilizado na compra.' },
      { heading: 'Defeito, avaria ou divergência da oferta', body: 'Se receber um item com problema ou diferente do ofertado, entre em contato para solicitar atendimento. Para vícios aparentes, o art. 26 do CDC prevê 30 dias para produtos não duráveis e 90 dias para duráveis, contados da entrega efetiva. Para vício oculto, a contagem começa quando o problema se evidencia. As soluções legais aplicáveis são preservadas, como substituição, restituição ou abatimento, conforme o caso.' },
      { heading: 'Flores, alimentos e itens personalizados', body: 'Informe à loja as características do produto e a situação do pedido para orientar a coleta, devolução ou solução adequada. A condição de produto perecível ou personalizado, por si só, não é apresentada como exclusão automática dos direitos previstos no CDC.' },
    ],
    sources: [cdc, ecommerce],
  },
  cookies: {
    title: 'Política de Cookies e Armazenamento Local',
    subtitle: 'O que a vitrine guarda no navegador',
    sections: [
      { heading: 'Sacola, favoritos e aviso de privacidade', body: 'O armazenamento local mantém a sacola, suas opções e mensagens de cartão, os identificadores de favoritos e o registro de que o aviso de privacidade foi fechado. Isso permite retomar a navegação no mesmo navegador. A sacola, os favoritos e o aviso não têm expiração automática definida pela vitrine.' },
      { heading: 'Cookies, cache e serviços externos', body: 'A vitrine atual não grava cookies próprios nem usa ferramentas de análise de navegação ou publicidade. O navegador pode usar cache para reaproveitar imagens, fontes e outros arquivos. Ao abrir WhatsApp ou redes sociais a partir do site, esses serviços aplicam suas próprias regras de privacidade e cookies.' },
      { heading: 'Como apagar os dados', body: 'Você pode limpar a sacola e os favoritos na loja ou apagar os dados deste site nas configurações do navegador. Ao apagar os dados do site, o aviso pode voltar a aparecer. Esse procedimento não apaga mensagens já enviadas no WhatsApp.' },
    ],
    sources: [{ label: 'Guia de cookies da ANPD', href: 'https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf' }],
  },
};
