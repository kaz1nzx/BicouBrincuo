/**
 * Textos do guia de uso do painel. Só explicações: nada aqui lê ou grava
 * os dados da loja.
 */
export type TourStep = {
  /** Seletor CSS do elemento destacado. Sem alvo, o cartão fica no centro. */
  target?: string;
  title: string;
  body: string;
  /** Elemento do menu lateral: no celular, a gaveta do menu é aberta. */
  menu?: boolean;
};

const nav = (path: string) =>
  `.sidebar nav a[href="/painel${path ? "/" + path : ""}"]`;

export const mainTour: TourStep[] = [
  {
    title: "Bem-vinda ao seu ateliê!",
    body: "Vou te mostrar onde fica cada coisa. Leva uns 2 minutos. Você pode pular quando quiser e rever este passeio depois, no botão de ajuda (?) lá em cima.",
  },
  {
    target: ".global-search",
    title: "Busca",
    body: "Digite o nome de um material, peça, brinquedo, cliente, fornecedor ou número de pedido para ir direto até ele.",
  },
  {
    target: ".store-link",
    title: "Ver minha loja",
    body: "Abre a sua loja virtual numa nova aba, do jeito que os clientes veem.",
  },
  {
    target: ".notification",
    title: "Avisos",
    body: "O sininho mostra itens com estoque baixo e pedidos em aberto. Quando aparece uma bolinha, tem algo pedindo atenção.",
  },
  {
    target: nav(""),
    menu: true,
    title: "Visão geral",
    body: "O resumo do ateliê: faturamento e lucro do mês, pedidos, valor em estoque, produções em andamento e alertas.",
  },
  {
    target: nav("materiais"),
    menu: true,
    title: "Matérias-primas",
    body: "Tudo o que você compra para fabricar: madeiras, cordas, sisal, argolas… Cada material tem uma unidade (cm, un, kg…). Aqui você cadastra materiais novos e vê quanto tem de cada um.",
  },
  {
    target: nav("compras"),
    menu: true,
    title: "Compras",
    body: "Chegou material? Registre a compra aqui. A quantidade entra no estoque e o custo do material é atualizado, já somando frete e outros custos.",
  },
  {
    target: nav("pecas"),
    menu: true,
    title: "Peças",
    body: "Pedaços de madeira no tamanho certo (por exemplo, um poleiro de 10 cm). Cada peça vem de uma madeira cadastrada em cm.",
  },
  {
    target: nav("transformacao"),
    menu: true,
    title: "Transformação",
    body: "Cortou madeira? Registre aqui quanto usou, quais peças saíram e quanto perdeu. A madeira sai do estoque, as peças entram e o custo é dividido entre elas.",
  },
  {
    target: nav("perdas"),
    menu: true,
    title: "Perdas",
    body: "Algo quebrou, estragou ou deu defeito? Registre a perda para o estoque ficar certo e o prejuízo aparecer nos relatórios.",
  },
  {
    target: nav("brinquedos"),
    menu: true,
    title: "Brinquedos",
    body: "Os brinquedos que você vende: preço, foto, ave indicada e do que cada um é feito (a ficha técnica). Aqui você também escolhe se ele aparece na loja virtual.",
  },
  {
    target: nav("ficha-tecnica"),
    menu: true,
    title: "Ficha técnica",
    body: "Mostra as peças e os materiais de cada brinquedo e quanto custa fazer uma unidade. Os custos se atualizam sozinhos quando os preços dos materiais mudam.",
  },
  {
    target: nav("producao"),
    menu: true,
    title: "Produção",
    body: "Vai montar brinquedos? Crie uma produção. Quando ela é concluída, as peças e materiais saem do estoque e os brinquedos prontos entram. Aqui também aparece o que os pedidos estão precisando.",
  },
  {
    target: nav("estoque"),
    menu: true,
    title: "Estoque",
    body: "Tudo o que você tem: materiais, peças e brinquedos prontos, o que está abaixo do mínimo e o histórico de cada entrada e saída.",
  },
  {
    target: nav("pedidos"),
    menu: true,
    title: "Pedidos",
    body: "Pedidos feitos por você ou pela loja virtual. O número ao lado mostra quantos estão em aberto. Ao marcar um pedido como Enviado, os brinquedos saem do estoque e a venda é registrada.",
  },
  {
    target: nav("clientes"),
    menu: true,
    title: "Clientes",
    body: "Os contatos de quem compra de você. Dá para ver os pedidos de cada cliente e escolher uma tabela de preço especial (por exemplo, revenda).",
  },
  {
    target: nav("vendas"),
    menu: true,
    title: "Vendas",
    body: "O resumo das vendas por período: faturamento, lucro e os brinquedos mais vendidos.",
  },
  {
    target: nav("fornecedores"),
    menu: true,
    title: "Fornecedores",
    body: "De quem você compra. Dá para ver todas as compras feitas com cada fornecedor.",
  },
  {
    target: nav("custos"),
    menu: true,
    title: "Custos",
    body: "Gastos do ateliê que não são material: aluguel, luz, internet, taxas… Eles entram no cálculo do lucro.",
  },
  {
    target: nav("precificacao"),
    menu: true,
    title: "Precificação",
    body: "Um simulador de preço: escolha o brinquedo, a margem de lucro que deseja e as taxas, e veja o preço sugerido.",
  },
  {
    target: nav("relatorios"),
    menu: true,
    title: "Relatórios",
    body: "Relatórios por período (financeiro, vendas, produção, estoque, compras e perdas), que podem ser baixados em PDF, Excel ou CSV.",
  },
  {
    target: nav("loja-virtual"),
    menu: true,
    title: "Loja virtual",
    body: "A sua vitrine online. Mostra quantos brinquedos estão à venda e o botão para abrir a loja. Os pedidos feitos lá chegam sozinhos em Pedidos.",
  },
  {
    target: nav("configuracoes"),
    menu: true,
    title: "Configurações",
    body: "Nome, logo e as regras do negócio (frete, taxas, perda estimada…), além das tabelas de preço para clientes especiais.",
  },
  {
    target: ".collapse-toggle",
    title: "Recolher o menu",
    body: "Quer mais espaço na tela? Esta setinha deixa o menu só com os ícones. Clique de novo para abrir.",
  },
  {
    target: ".fab",
    title: "Ações rápidas",
    body: "O botão + abre atalhos para registrar uma compra, um pedido, uma produção, uma perda, um material ou um cliente.",
  },
  {
    target: ".account-card",
    menu: true,
    title: "Sua conta",
    body: "Clicando aqui você abre o “Como usar”, fala com o suporte pelo WhatsApp, troca sua senha ou sai da conta.",
  },
  {
    target: ".help-btn",
    title: "Ajuda a qualquer hora",
    body: "Este botão abre o “Como usar”: o passeio de novo, o guia da tela em que você está e respostas para as dúvidas mais comuns.",
  },
  {
    title: "Pronto!",
    body: "Uma boa ordem para começar: 1) fornecedores e matérias-primas, 2) peças, 3) brinquedos com a ficha técnica, 4) clientes, compras e pedidos. Sempre que tiver dúvida numa tela, clique no (?) e escolha “Guia desta tela”.",
  },
];

/* Partes que se repetem nas telas de cadastro. */
const list = ".data-list, .product-grid, main .empty";
const searchBox = ".toolbar .search-input";
const edit = `main [aria-label^="Editar"], .product-card footer .btn`;
const remove = ".row-actions .danger, .product-card .danger";
const newButton = ".section-header .btn.primary";

function cadastro(o: {
  what: string;
  button: string;
  after: string;
  editTip: string;
  removeTip?: string;
  extra?: TourStep[];
}): TourStep[] {
  return [
    { target: ".section-header h1", title: "Para que serve", body: o.what },
    { target: newButton, title: "Cadastrar", body: o.button },
    {
      target: searchBox,
      title: "Encontrar",
      body: "Busque pelo nome ou código. Se houver categorias, dá para filtrar por elas ao lado.",
    },
    { target: list, title: "Onde aparece", body: o.after },
    ...(o.extra || []),
    { target: edit, title: "Editar", body: o.editTip },
    {
      target: remove,
      title: "Excluir",
      body:
        o.removeTip ||
        "A lixeira exclui o cadastro. Se ele já tiver sido usado (em compras, peças, pedidos…), o sistema não deixa excluir, para não perder o histórico.",
    },
  ];
}

export const screenTours: Record<string, TourStep[]> = {
  "": [
    {
      target: ".dashboard-heading h1",
      title: "Visão geral",
      body: "O resumo do seu ateliê. Tudo aqui é calculado sozinho a partir das compras, produções, pedidos e despesas que você registra.",
    },
    {
      target: ".metric-grid",
      title: "Números do mês",
      body: "Faturamento: vendas com envio confirmado. Lucro estimado: o faturamento menos o custo dos brinquedos, taxas, despesas e perdas. Também mostra pedidos, produtos vendidos, valor em estoque e produções em andamento.",
    },
    {
      title: "Mais abaixo",
      body: "Você encontra o gráfico dos últimos 6 meses, os itens com estoque baixo, os pedidos que precisam de atenção e os brinquedos mais vendidos.",
    },
  ],
  materiais: cadastro({
    what: "Aqui ficam as matérias-primas: madeiras, cordas, sisal, argolas, cola… Tudo o que você compra para fabricar.",
    button:
      "Abre o formulário de um material novo. O mais importante é escolher a unidade certa: madeira que vira peça deve ser em cm.",
    after:
      "Depois de salvar, o material aparece nesta lista com o saldo em estoque e o custo de cada unidade. Quando o saldo chega no mínimo, aparece “Estoque baixo”.",
    editTip:
      "O lápis abre o cadastro para corrigir nome, categoria, mínimo ou custo. O saldo não se edita aqui: ele muda com compras, cortes, produções e perdas.",
  }),
  compras: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Cada vez que chegar material, registre a compra aqui. É assim que o estoque e o custo dos materiais ficam certos.",
    },
    {
      target: newButton,
      title: "Nova compra",
      body: "Escolha o material e o fornecedor, a quantidade (na mesma unidade do material: se é em cm, uma barra de 2 m são 200) e quanto pagou. Frete e outros custos entram no custo do material.",
    },
    {
      target: searchBox,
      title: "Encontrar",
      body: "Busque por material, fornecedor, número da nota ou data.",
    },
    {
      target: ".data-list, main .empty",
      title: "Onde aparece",
      body: "As compras ficam listadas aqui. Ao salvar, a quantidade entra no estoque do material e o custo médio dele é recalculado.",
    },
    {
      target: edit,
      title: "Corrigir uma compra",
      body: "O lápis corrige uma compra. Se o material dela já foi usado depois (num corte, produção, perda ou venda), o sistema não deixa mudar, para não bagunçar os custos.",
    },
  ],
  pecas: cadastro({
    what: "Peças são pedaços de madeira no tamanho certo, prontos para montar brinquedos. Cada peça vem de uma madeira cadastrada em cm.",
    button:
      "Abre o formulário de uma peça nova. Escolha a madeira de origem e o comprimento. O custo normalmente fica 0, porque ele é calculado quando você registra o corte em Transformação.",
    after:
      "Depois de salvar, a peça aparece aqui. Enquanto ainda não houve corte, o custo mostrado é uma estimativa pela madeira de origem.",
    editTip:
      "O lápis corrige o cadastro da peça. Para aumentar o estoque de peças, registre um corte em Transformação.",
  }),
  transformacao: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Aqui você registra quando corta a madeira para fazer peças.",
    },
    {
      target: newButton,
      title: "Registrar transformação",
      body: "Escolha a madeira, quanto usou (em cm), quais peças saíram e quantas de cada, e quanto foi de perda. A conta precisa fechar: peças + perda = madeira usada.",
    },
    {
      target: ".data-list, main .empty",
      title: "Onde aparece",
      body: "Os cortes ficam listados aqui. Ao salvar, a madeira sai do estoque, as peças entram e o custo da madeira é dividido entre as peças aproveitadas.",
    },
  ],
  perdas: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Registre aqui o que quebrou, estragou, deu defeito ou foi perdido: materiais, peças ou brinquedos prontos.",
    },
    {
      target: ".mini-metrics",
      title: "Resumo",
      body: "Quanto as perdas custaram neste mês e a perda média nos cortes de madeira.",
    },
    {
      target: newButton,
      title: "Registrar perda",
      body: "Escolha o tipo (material, peça ou brinquedo), o item, a quantidade e o motivo. O item sai do estoque e o custo entra no cálculo do lucro.",
    },
    {
      target: ".data-list, main .empty",
      title: "Onde aparece",
      body: "As perdas registradas ficam listadas aqui.",
    },
  ],
  brinquedos: cadastro({
    what: "Sua coleção de brinquedos: preço, foto, custo, margem e se aparece na loja.",
    button:
      "Abre o formulário de um brinquedo novo. Além dos dados e da foto, lá embaixo você monta a ficha técnica: as peças e materiais que vão em cada unidade.",
    after:
      "Depois de salvar, o brinquedo aparece aqui num cartão com preço, estoque, custo da ficha e margem. Se “Exibir na loja virtual” estiver marcado, ele também aparece na loja.",
    editTip:
      "“Editar / ficha” abre o brinquedo para mudar preço, foto, descrição e a ficha técnica. O estoque de brinquedos aumenta pela Produção.",
  }),
  "ficha-tecnica": [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Mostra do que cada brinquedo é feito e quanto custa fazer uma unidade.",
    },
    {
      target: ".toolbar select",
      title: "Escolher o brinquedo",
      body: "Troque aqui o brinquedo que você quer ver.",
    },
    {
      target: ".toolbar .btn",
      title: "Mudar a ficha",
      body: "A ficha se edita junto com o brinquedo: este botão abre o cadastro dele em Brinquedos.",
    },
    {
      target: "main section.panel",
      title: "Custos",
      body: "Cada peça e material com o custo atual. Quando o custo de um material muda (por uma compra nova), o custo do brinquedo acompanha.",
    },
  ],
  producao: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Organize o que vai ser montado e acompanhe cada produção.",
    },
    {
      target: ".planning",
      title: "O que os pedidos precisam",
      body: "O sistema soma os pedidos em aberto, desconta os brinquedos já prontos e mostra o que falta produzir, as peças a cortar e os materiais a comprar.",
    },
    {
      target: newButton,
      title: "Nova produção",
      body: "Escolha o brinquedo, a quantidade, o responsável, a prioridade e o prazo. Pode ligar a um pedido, se quiser.",
    },
    {
      target: ".tabs",
      title: "Filtrar",
      body: "Veja todas, só as em aberto ou só as concluídas.",
    },
    {
      target: `[aria-label="Atualizar status da produção"]`,
      title: "Mudar a situação",
      body: "Planejada → Em andamento → Concluída. Ao concluir, as peças e materiais da ficha saem do estoque e os brinquedos prontos entram. A produção é concluída por inteiro.",
    },
  ],
  estoque: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Tudo o que você tem, num só lugar.",
    },
    {
      target: ".mini-metrics",
      title: "Resumo",
      body: "Quanto dinheiro está parado em estoque e quantos itens estão abaixo do mínimo.",
    },
    {
      target: ".tabs",
      title: "Abas",
      body: "Materiais, Peças e Brinquedos mostram o saldo de cada item. Movimentações mostra o histórico de cada entrada e saída, com o custo e o saldo depois de cada uma.",
    },
    {
      title: "Por que não edito o saldo aqui?",
      body: "Para o estoque e os custos ficarem certos, o saldo só muda por compras, cortes, produções, perdas e pedidos enviados.",
    },
  ],
  pedidos: [
    {
      target: ".section-header h1",
      title: "Para que serve",
      body: "Todos os pedidos: os que você cadastra e os que chegam pela loja virtual.",
    },
    {
      target: newButton,
      title: "Novo pedido",
      body: "Escolha o cliente, os brinquedos e as quantidades, o prazo, o desconto, o frete e a forma de pagamento. Se o cliente tem tabela de preço, os preços dela são usados.",
    },
    {
      target: ".tabs",
      title: "Filtrar",
      body: "Veja todos, só os em aberto ou só os concluídos.",
    },
    {
      target: ".data-list",
      title: "Abrir um pedido",
      body: "Clique num pedido para ver os detalhes e mudar a situação: Novo → Aguardando produção → Em produção → Pronto → Enviado → Entregue.",
    },
    {
      title: "Quando o estoque sai?",
      body: "Ao marcar Enviado: os brinquedos saem do estoque e a venda entra no faturamento. Cancelar antes do envio libera os brinquedos reservados. Depois de enviado, o pedido só pode ser marcado como Entregue.",
    },
  ],
  "pedidos/detalhe": [
    {
      target: ".section-header h1",
      title: "Detalhes do pedido",
      body: "Cliente, prazo, brinquedos, valores e o que falta para atender o pedido.",
    },
    {
      target: ".stack-label",
      title: "Situação do pedido",
      body: "Mude aqui conforme o pedido avança. Ao escolher Enviado, os brinquedos saem do estoque e a venda é registrada.",
    },
  ],
  clientes: cadastro({
    what: "Os contatos de quem compra de você.",
    button:
      "Abre o formulário de um cliente novo: nome, WhatsApp, e-mail, endereço e, se for o caso, uma tabela de preço especial (como revenda).",
    after:
      "Depois de salvar, o cliente aparece aqui e pode ser escolhido nos pedidos. Clientes que compram pela loja virtual também aparecem aqui.",
    editTip:
      "O lápis abre o cadastro para corrigir os dados. A setinha ao lado mostra os pedidos do cliente.",
  }),
  fornecedores: cadastro({
    what: "As empresas e pessoas de quem você compra materiais.",
    button:
      "Abre o formulário de um fornecedor novo: nome, contato e endereço.",
    after:
      "Depois de salvar, o fornecedor aparece aqui e pode ser escolhido nas compras e no cadastro dos materiais.",
    editTip:
      "O lápis abre o cadastro para corrigir os dados. A setinha ao lado mostra as compras feitas com ele.",
  }),
  custos: cadastro({
    what: "Gastos do ateliê que não são material: aluguel, luz, internet, taxas, anúncios…",
    button:
      "Abre o formulário de uma despesa nova: nome, categoria, valor e data.",
    after:
      "Depois de salvar, a despesa aparece aqui e entra no lucro estimado do mês dela.",
    editTip:
      "O lápis abre a despesa para corrigir. Dica: se você já colocou o aluguel e a luz como “custo fixo proporcional” nos brinquedos, não lance de novo aqui, senão conta duas vezes.",
  }),
  vendas: [
    {
      target: ".section-header h1",
      title: "Vendas",
      body: "O resumo das vendas no período escolhido. Uma venda conta quando o pedido é marcado como Enviado.",
    },
    {
      target: ".report-toolbar",
      title: "Período",
      body: "Escolha as datas para ver os números do período.",
    },
    {
      target: ".mini-metrics",
      title: "Números",
      body: "Faturamento, lucro e outros totais do período. O faturamento não inclui o frete.",
    },
  ],
  relatorios: [
    {
      target: ".section-header h1",
      title: "Relatórios",
      body: "Os números do ateliê para ajudar nas decisões.",
    },
    {
      target: ".report-toolbar",
      title: "Período e tipo",
      body: "Escolha as datas e o relatório: financeiro, vendas, produção, estoque, compras ou perdas. Daqui você baixa em PDF, Excel ou CSV.",
    },
    {
      target: ".mini-metrics",
      title: "Resumo",
      body: "Os totais do período escolhido.",
    },
  ],
  precificacao: [
    {
      target: ".section-header h1",
      title: "Precificação",
      body: "Um simulador para descobrir o preço certo de cada brinquedo. Ele não muda o preço sozinho.",
    },
    {
      target: ".price-panel",
      title: "Simular",
      body: "Escolha o brinquedo e informe a margem que você quer, os impostos, taxas e comissões. O sistema parte do custo da ficha técnica.",
    },
    {
      target: ".big-price",
      title: "Preço sugerido",
      body: "O preço que cobre os custos e as taxas e ainda deixa a margem escolhida. Para usar, mude o preço no cadastro do brinquedo.",
    },
    {
      target: ".price-scenarios",
      title: "Outras margens",
      body: "Compare o preço com margens diferentes.",
    },
  ],
  "loja-virtual": [
    {
      target: ".section-header h1",
      title: "Loja virtual",
      body: "A sua vitrine online, onde os clientes escolhem e fazem pedidos.",
    },
    {
      target: ".store-preview .badge",
      title: "O que aparece na loja",
      body: "Só aparecem os brinquedos ativos e com “Exibir na loja virtual” marcado, no cadastro de Brinquedos.",
    },
    {
      target: ".store-preview .btn.primary",
      title: "Abrir a loja",
      body: "Abre a loja numa nova aba. Os pedidos feitos lá chegam sozinhos em Pedidos. A loja não cobra: o pagamento e o frete você combina com o cliente.",
    },
  ],
  configuracoes: [
    {
      target: ".section-header h1",
      title: "Configurações",
      body: "As informações e regras do seu ateliê.",
    },
    {
      target: ".settings-panel",
      title: "Identidade e regras",
      body: "Nome, logo, frete, taxas e a perda estimada nos cortes. Essas regras entram nos cálculos de preço, planejamento e lucro.",
    },
    {
      target: ".price-tables",
      title: "Tabelas de preço",
      body: "Crie tabelas como “Revenda” ou “Atacado”. Depois, no brinquedo, defina o preço de cada tabela e, no cliente, escolha a tabela dele.",
    },
    {
      target: ".backup-panel",
      title: "Cópia de segurança",
      body: "Baixa uma planilha do Excel com todos os dados do ateliê, para guardar no computador ou no Google Drive. Fazer a cópia não muda nada no sistema. Uma vez por mês é uma boa frequência.",
    },
  ],
};

/** Chave do guia da tela a partir do endereço. */
export function screenKey(path: string) {
  const parts = path
    .replace(/^\/painel\/?/, "")
    .split("/")
    .filter(Boolean);
  if (parts[0] === "pedidos" && parts.length === 2) return "pedidos/detalhe";
  return parts[0] || "";
}

/** Dicas mostradas dentro dos formulários de cadastro. */
export type FormTip = { title: string; tips: string[]; after: string };
export const formTips: Record<string, FormTip> = {
  materials: {
    title: "Como cadastrar um material",
    tips: [
      "Unidade: escolha como você mede o material. Madeira que vira peça precisa ser em cm. Depois que o material é usado, a unidade não muda mais.",
      "Estoque inicial: quanto você tem hoje. Depois, o saldo só muda por compras, cortes, produções e perdas.",
      "Estoque mínimo: quando o saldo chegar nele, o sistema avisa que está acabando.",
      "Custo unitário inicial: quanto custou cada unidade (cada cm, cada metro, cada un…).",
    ],
    after:
      "Depois de salvar, o material aparece na lista de Matérias-primas. Para editar, clique no lápis ao lado dele.",
  },
  parts: {
    title: "Como cadastrar uma peça",
    tips: [
      "Madeira de origem: só aparecem as madeiras cadastradas em cm.",
      "Comprimento: o tamanho da peça em cm. Largura, altura e diâmetro são opcionais.",
      "Custo: normalmente deixe 0. Ele é calculado quando você registra o corte em Transformação.",
      "Estoque inicial: peças que você já tem cortadas hoje.",
    ],
    after:
      "Depois de salvar, a peça aparece na lista de Peças e pode ser usada na ficha técnica dos brinquedos. Para editar, clique no lápis ao lado dela.",
  },
  products: {
    title: "Como cadastrar um brinquedo",
    tips: [
      "Código / SKU: um código seu para identificar o brinquedo (ex.: BAL-01).",
      "Preço de venda: o preço para o cliente final. Para preços de revenda, use as tabelas de preço (em Configurações).",
      "Foto: use “Enviar foto do brinquedo” (até 4 MB).",
      "Mão de obra, custo fixo e embalagem: valores por unidade que somam no custo do brinquedo.",
      "Exibir na loja virtual: marque para o brinquedo aparecer na loja.",
      "Ficha técnica (lá embaixo): adicione as peças e os materiais que vão em cada unidade. É com ela que o sistema calcula o custo e o que precisa produzir.",
    ],
    after:
      "Depois de salvar, o brinquedo aparece em Brinquedos (e na loja, se marcado). Para editar, clique em “Editar / ficha” no cartão dele. O estoque de brinquedos aumenta pela Produção.",
  },
  customers: {
    title: "Como cadastrar um cliente",
    tips: [
      "Só o nome é obrigatório. Telefone e endereço ajudam na hora de enviar.",
      "Tabela de preço: deixe em “Cliente final” ou escolha uma tabela especial, como revenda. Os pedidos dele usam esses preços.",
    ],
    after:
      "Depois de salvar, o cliente aparece em Clientes e pode ser escolhido nos pedidos. Para editar, clique no lápis ao lado dele.",
  },
  suppliers: {
    title: "Como cadastrar um fornecedor",
    tips: [
      "Só o nome é obrigatório. Telefone e e-mail ajudam a encontrar o contato depois.",
    ],
    after:
      "Depois de salvar, o fornecedor aparece em Fornecedores e pode ser escolhido nas compras e nos materiais. Para editar, clique no lápis ao lado dele.",
  },
  expenses: {
    title: "Como lançar uma despesa",
    tips: [
      "Use para gastos que não são material: aluguel, luz, internet, taxas, anúncios…",
      "A data define em que mês a despesa entra no lucro.",
      "Se esse gasto já está no “custo fixo proporcional” dos brinquedos, não lance aqui também.",
    ],
    after:
      "Depois de salvar, a despesa aparece em Custos. Para editar, clique no lápis ao lado dela.",
  },
  compras: {
    title: "Como registrar uma compra",
    tips: [
      "Quantidade: na mesma unidade do material. Se a madeira é em cm e você comprou uma barra de 2 metros, digite 200.",
      "Valor dos materiais: o total pago pelos materiais, sem o frete.",
      "Frete e outros custos: entram no custo do material.",
    ],
    after:
      "Depois de salvar, a quantidade entra no estoque e o custo do material é atualizado. A compra aparece na lista de Compras, onde o lápis permite corrigir.",
  },
  transformacao: {
    title: "Como registrar um corte",
    tips: [
      "Madeira utilizada: o total de madeira que você cortou, em cm.",
      "Peças: adicione cada peça que saiu e a quantidade.",
      "Perda: o que sobrou e não deu para usar, em cm.",
      "A conta precisa fechar: soma das peças + perda = madeira utilizada. Ex.: 20 peças de 5 cm + 20 cm de perda = 120 cm.",
    ],
    after:
      "Depois de salvar, a madeira sai do estoque, as peças entram e o custo da madeira é dividido entre elas.",
  },
  perdas: {
    title: "Como registrar uma perda",
    tips: [
      "Escolha primeiro o tipo (material, peça ou brinquedo) e depois o item.",
      "Quantidade: na unidade do item.",
    ],
    after:
      "Depois de salvar, o item sai do estoque e o custo da perda entra no lucro do mês. A perda aparece na lista de Perdas.",
  },
  producao: {
    title: "Como criar uma produção",
    tips: [
      "Escolha o brinquedo e quantos vai montar. Ele precisa ter ficha técnica.",
      "Pedido relacionado: opcional, para saber para qual pedido está produzindo.",
    ],
    after:
      "A produção aparece na lista. Quando terminar, mude a situação para Concluída: as peças e materiais saem do estoque e os brinquedos prontos entram.",
  },
  pedidos: {
    title: "Como cadastrar um pedido",
    tips: [
      "Escolha o cliente. Se ele tem tabela de preço, ela é usada.",
      "Adicione os brinquedos e as quantidades.",
      "Desconto e frete são em reais (R$).",
    ],
    after:
      "O pedido aparece em Pedidos e reserva os brinquedos que já estão prontos. Abra o pedido para mudar a situação. Ao marcar Enviado, os brinquedos saem do estoque e a venda é registrada.",
  },
};

/** Perguntas frequentes da central “Como usar”. */
export const faq: { q: string; a: string }[] = [
  {
    q: "Cadastrei um item. Onde ele aparece?",
    a: "Na lista da própria tela onde você cadastrou: materiais em Matérias-primas, peças em Peças, brinquedos em Brinquedos e assim por diante. Use a busca lá em cima para encontrar rápido.",
  },
  {
    q: "Como edito algo que já cadastrei?",
    a: "Vá até a tela do item e clique no lápis ao lado dele. Nos brinquedos, o botão se chama “Editar / ficha”. Pedidos e produções mudam pela situação (status).",
  },
  {
    q: "Por que não consigo mudar o estoque direto?",
    a: "Para o estoque e os custos ficarem certos, o saldo só muda por movimentos: compras (entra material), Transformação (madeira vira peças), Produção (peças viram brinquedos), Perdas e pedidos enviados (brinquedos saem).",
  },
  {
    q: "Por que a unidade do material está travada?",
    a: "Depois que o material foi usado em peças, fichas técnicas, cortes ou produções, a unidade não pode mudar, senão as contas antigas ficariam erradas.",
  },
  {
    q: "Qual a diferença entre Transformação e Produção?",
    a: "Transformação é cortar a madeira em peças. Produção é montar os brinquedos com as peças e materiais da ficha técnica.",
  },
  {
    q: "Quando o brinquedo sai do estoque e a venda conta?",
    a: "Quando o pedido é marcado como Enviado. Entregue só finaliza a entrega.",
  },
  {
    q: "Como funciona um pedido da loja virtual?",
    a: "O cliente escolhe os brinquedos e envia o pedido. Ele aparece sozinho em Pedidos. A loja não cobra: o pagamento, o prazo e o frete você combina com o cliente.",
  },
  {
    q: "Como guardo uma cópia dos meus dados?",
    a: "Em Configurações, clique em “Baixar cópia dos meus dados”. A planilha tem uma aba para cada parte (brinquedos, clientes, pedidos…) e abre no Excel ou no Google Planilhas. Guarde num lugar seguro, como o Google Drive. Baixar a cópia não muda nada no sistema.",
  },
  {
    q: "Por que não consigo excluir um cadastro?",
    a: "Cadastros que já têm movimentações ou estão ligados a outros (compras, fichas, pedidos) ficam guardados para manter o histórico.",
  },
  {
    q: "Como o custo do brinquedo é calculado?",
    a: "Soma o custo das peças e materiais da ficha técnica com a mão de obra, o custo fixo proporcional e a embalagem. Quando o custo de um material muda, o do brinquedo acompanha.",
  },
  {
    q: "Comprei uma barra de 2 metros, mas a madeira é em cm. O que digito?",
    a: "200. A quantidade é sempre na unidade do material. O sistema não converte metros em centímetros sozinho.",
  },
];
