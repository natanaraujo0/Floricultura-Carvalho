import { CategoryMeta, ChocolateAddon, Product, RoseColorOption } from '../types';

export const STORE_INFO = {
  name: 'Floricultura Carvalho',
  tagline: 'Flores que encantam, gestos que marcam.',
  address: 'Rua Luiz Gonzaga dos Santos, 702 — Maracanaú, CE',
  hours: 'Segunda a Sábado · 08:00 às 20:20 | Domingo · 08:00 às 13:00',
  whatsappNumber: '5585999999999',
};

export const CATEGORIES: CategoryMeta[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'mais-vendidos', label: 'Mais vendidos' },
  { id: 'botoes', label: 'Botões de flores' },
  { id: 'buques', label: 'Buquês' },
  { id: 'buques-especiais', label: 'Buquês especiais' },
  { id: 'cestas', label: 'Cestas' },
  { id: 'chocolates', label: 'Chocolates' },
  { id: 'pelucias', label: 'Pelúcias' },
];

export const ROSE_COLORS_BASIC: RoseColorOption[] = [
  {
    id: 'vermelha',
    label: 'Vermelha',
    swatchStyle: 'linear-gradient(135deg, #A31621 0%, #6D0F16 100%)',
  },
  {
    id: 'rosa',
    label: 'Rosa',
    swatchStyle: 'linear-gradient(135deg, #F3A5BA 0%, #D97996 100%)',
  },
  {
    id: 'branca',
    label: 'Branca',
    swatchStyle: 'linear-gradient(135deg, #FFFFFF 0%, #ECE6DC 100%)',
  },
];

export const ROSE_COLORS_BOUQUET: RoseColorOption[] = [
  {
    id: 'brancas',
    label: 'Brancas',
    swatchStyle: 'linear-gradient(135deg, #FFFFFF 0%, #ECE6DC 100%)',
  },
  {
    id: 'rosas',
    label: 'Rosas',
    swatchStyle: 'linear-gradient(135deg, #F3A5BA 0%, #D97996 100%)',
  },
  {
    id: 'vermelhas',
    label: 'Vermelhas',
    swatchStyle: 'linear-gradient(135deg, #A31621 0%, #6D0F16 100%)',
  },
  {
    id: 'variadas',
    label: 'Cores variadas',
    swatchStyle:
      'conic-gradient(from 45deg, #A31621 0deg 120deg, #F3A5BA 120deg 240deg, #F5EFE6 240deg 360deg)',
  },
];

export const CHOCOLATE_ADDONS: ChocolateAddon[] = [
  {
    id: 'viermon-leite',
    name: 'Viermon ao Leite',
    subtitle: 'Bombons com praliné de castanha de caju',
    price: 74.99,
    image: '/src/assets/images/choc_viermon_leite_hd_1796958547985.jpg',
  },
  {
    id: 'viermon-especial',
    name: 'Viermon Você é Especial',
    subtitle: 'Caixa coração ao leite crocante 84g',
    price: 59.99,
    image: '/src/assets/images/choc_viermon_especial_hd_1796958545879.jpg',
  },
  {
    id: 'viermon-zero',
    name: 'Viermon Zero Açúcar',
    subtitle: 'Bombons ao leite zero adição de açúcar',
    price: 74.99,
    image: '/src/assets/images/choc_viermon_zero_hd_1796958549067.jpg',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'buque-coloridas-laco-dourado',
    name: 'Buquê de Rosas Coloridas e Laço Dourado',
    category: 'buques',
    categoryLabel: 'Buquês',
    isBestseller: true,
    shortDescription: 'Rosas vermelhas e rosas com acabamento elegante e laço dourado.',
    fullDescription:
      'Arranjo autoral preparado à mão com rosas frescas selecionadas, folhagem de solidago, mosquitinho delicado e embalagem de alto contraste finalizada com laço de cetim dourado.',
    basePrice: 100.0,
    priceFrom: true,
    image: '/assets/products/buque_coloridas_dourado.png',
    colors: ROSE_COLORS_BOUQUET,
    stemTiers: [
      { count: 3, label: '3 rosas', price: 100.0 },
      { count: 4, label: '4 rosas', price: 130.0 },
      { count: 6, label: '6 rosas', price: 180.0 },
      { count: 8, label: '8 rosas', price: 225.0 },
      { count: 10, label: '10 rosas', price: 265.0 },
    ],
    includes: [
      'Rosas frescas de haste longa',
      'Embalagem dupla acetinada e laço dourado',
      'Cartão dedicatória impresso na loja',
    ],
    availabilityNote: 'Pronta entrega em Maracanaú',
  },
  {
    id: 'botao-rosas-vermelhas',
    name: 'Botão de Rosas Vermelhas',
    category: 'botoes',
    categoryLabel: 'Botões de flores',
    isBestseller: true,
    isPromo: true,
    originalPrice: 59.9,
    shortDescription: 'Botões selecionados em papel rosê acetinado e laço de cetim.',
    fullDescription:
      'Gesto sutil e inesquecível: dois botões de rosa fresca acompanhados de tuia, mosquitinho branco e laço acetinado feito na hora.',
    basePrice: 49.99,
    image: '/assets/products/botao_rosas_vermelhas.png',
    colors: ROSE_COLORS_BASIC,
    includes: [
      'Botões frescos com folhagem natural',
      'Embalagem rosê estruturada e laço de cetim',
      'Cartão dedicatória cortesia',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'buque-rosas-classico',
    name: 'Buquê de Rosas Encanto',
    category: 'buques',
    categoryLabel: 'Buquês',
    isBestseller: true,
    shortDescription: 'Clássico buquê de rosas envolto em papel creme e laço marrom.',
    fullDescription:
      'Composição atemporal em tons quentes: rosas frescas envolvidas em papel manteiga bege de alta gramatura e laço de cetim acobreado.',
    basePrice: 100.0,
    priceFrom: true,
    image: '/assets/products/buque_rosas_classico.png',
    colors: ROSE_COLORS_BOUQUET,
    stemTiers: [
      { count: 3, label: '3 rosas', price: 100.0 },
      { count: 4, label: '4 rosas', price: 130.0 },
      { count: 6, label: '6 rosas', price: 180.0 },
      { count: 8, label: '8 rosas', price: 225.0 },
      { count: 10, label: '10 rosas', price: 265.0 },
    ],
    includes: [
      'Rosas frescas com mosquitinho e solidago',
      'Papel editorial creme e laço acetinado',
      'Cartão dedicatória incluso',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'buque-vermelho-elegante',
    name: 'Buquê Vermelho Elegante',
    category: 'buques-especiais',
    categoryLabel: 'Buquês especiais',
    isBestseller: true,
    shortDescription: 'Embalagem rubi intensa com laço duplo e folhagens nobres.',
    fullDescription:
      'Ideal para momentos marcantes. Rosas de pétalas aveludadas em contraste com papel vermelho acetinado e dupla fita de cetim.',
    basePrice: 100.0,
    priceFrom: true,
    image: '/assets/products/buque_vermelho_elegante.png',
    colors: ROSE_COLORS_BOUQUET,
    stemTiers: [
      { count: 3, label: '3 rosas', price: 100.0 },
      { count: 4, label: '4 rosas', price: 130.0 },
      { count: 6, label: '6 rosas', price: 180.0 },
      { count: 8, label: '8 rosas', price: 225.0 },
      { count: 10, label: '10 rosas', price: 265.0 },
    ],
    includes: [
      'Rosas nobres e mosquitinho branco',
      'Acabamento rubi estruturado com laço duplo',
      'Cartão dedicatória personalizado',
    ],
    availabilityNote: 'Sob encomenda ou pronta entrega',
  },
  {
    id: 'caixa-balao-com-muito-amor',
    name: 'Caixa Coração "Com Muito Amor"',
    category: 'buques-especiais',
    categoryLabel: 'Buquês especiais',
    isBestseller: true,
    isPromo: true,
    originalPrice: 159.9,
    shortDescription: 'Caixa presenteável repleta de rosas e balão metalizado coração.',
    fullDescription:
      'Presente completo de alto impacto visual: caixa rígida personalizada acompanhada de arranjo de rosas frescas e balão metalizado coração.',
    basePrice: 139.9,
    image: '/assets/products/caixa_balao_coracao.png',
    colors: ROSE_COLORS_BASIC,
    includes: [
      'Caixa rígida "Com Muito Amor"',
      'Balão metalizado coração e laço vermelho',
      'Cartão dedicatória incluso',
    ],
    availabilityNote: 'Pronta entrega em Maracanaú',
  },
  {
    id: 'botao-rosa-branca-kraft',
    name: 'Dueto Botão Kraft & Dourado',
    category: 'botoes',
    categoryLabel: 'Botões de flores',
    shortDescription: 'Rosa branca e vermelha em cone kraft natural com fita bordada.',
    fullDescription:
      'Combinação equilibrada entre a pureza da rosa branca e a intensidade da rosa vermelha, abraçadas por cone kraft natural e fita com borda dourada.',
    basePrice: 54.99,
    image: '/assets/products/botao_rosa_branca_dourado.png',
    colors: ROSE_COLORS_BASIC,
    includes: [
      'Dueto de rosas frescas contrastantes',
      'Cone em papel kraft e fita dupla dourada',
      'Cartão dedicatória cortesia',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'cesta-cafe-da-manha-carvalho',
    name: 'Cesta Café da Manhã Carvalho',
    category: 'cestas',
    categoryLabel: 'Cestas',
    shortDescription: 'Seleção artesanal matinal com botão de rosa e mimos frescos.',
    fullDescription:
      'Montada na manhã da entrega com itens frescos de padaria artesanal, frutas da estação, suco natural, bombons finos e um botão de rosa para abrir o dia.',
    basePrice: 195.0,
    image: '/src/assets/images/cesta_cafe_manha_1796958548458.jpg',
    includes: [
      'Cesta trançada embalada com laço de cetim',
      'Itens matinais frescos + suco e bombons',
      '1 botão de rosa natural + cartão mensagem',
    ],
    availabilityNote: 'Agendamento com 1 dia ou consulta via WhatsApp',
  },
  {
    id: 'cesta-encanto-vinho-chocolates',
    name: 'Cesta Encanto & Chocolates',
    category: 'cestas',
    categoryLabel: 'Cestas',
    shortDescription: 'Cesta presenteável com bombons selecionados e arranjo floral.',
    fullDescription:
      'Cesta de celebração com caixa de chocolates selecionados, seleção doce especial e mini arranjo de rosas naturais em acabamento presente.',
    basePrice: 179.9,
    image: '/src/assets/images/cesta_encanto_chocolates_1796958549426.jpg',
    includes: [
      'Cesta decorada em palha natural',
      'Chocolates selecionados e flores frescas',
      'Cartão dedicatória impresso',
    ],
    availabilityNote: 'Pronta entrega sob consulta',
  },
  {
    id: 'chocolate-viermon-ao-leite',
    name: 'Chocolate Viermon ao Leite',
    category: 'chocolates',
    categoryLabel: 'Chocolates',
    shortDescription: 'Bombons de chocolate ao leite com praliné de castanha de caju.',
    fullDescription:
      'Caixa presenteável Viermon com laço dourado e bombons artesanais recheados com praliné cremoso de castanha de caju.',
    basePrice: 74.99,
    image: '/src/assets/images/choc_viermon_leite_hd_1796958547985.jpg',
    includes: [
      'Caixa lacrada com laço dourado',
      'Bombons com praliné de castanha de caju',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'chocolate-viermon-especial',
    name: 'Chocolate Viermon Você é Especial',
    category: 'chocolates',
    categoryLabel: 'Chocolates',
    isPromo: true,
    originalPrice: 69.9,
    shortDescription: 'Caixa coração em madeira decorada com bombons crocantes 84g.',
    fullDescription:
      'Embalagem em formato de coração perfeita para acompanhar flores ou presentear com carinho.',
    basePrice: 59.99,
    image: '/src/assets/images/choc_viermon_especial_hd_1796958545879.jpg',
    includes: [
      'Caixa coração decorada com laço vermelho',
      'Bombons de chocolate ao leite crocante 84g',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'chocolate-viermon-zero',
    name: 'Chocolate Viermon Zero Açúcar',
    category: 'chocolates',
    categoryLabel: 'Chocolates',
    shortDescription: 'Bombons finos ao leite sem adição de açúcar.',
    fullDescription:
      'Opção inclusiva e sofisticada com todo o sabor do chocolate ao leite Viermon sem adição de açúcar.',
    basePrice: 74.99,
    image: '/src/assets/images/choc_viermon_zero_hd_1796958549067.jpg',
    includes: [
      'Caixa lacrada com laço dourado',
      'Chocolate ao leite zero adição de açúcar',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
  {
    id: 'pelucia-urso-carinho',
    name: 'Urso de Pelúcia & Laço de Cetim',
    category: 'pelucias',
    categoryLabel: 'Pelúcias',
    shortDescription: 'Pelúcia macia em tom creme com laço de cetim para acompanhar buquês.',
    fullDescription:
      'Companheiro fofo e antialérgico finalizado na loja com fita de cetim combinando com o seu buquê.',
    basePrice: 79.9,
    image: '/src/assets/images/pelucia_urso_carinho_1796958548442.jpg',
    includes: [
      'Pelúcia macia antialérgica',
      'Laço de cetim combinado ao pedido',
    ],
    availabilityNote: 'Pronta entrega hoje',
  },
];

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}
