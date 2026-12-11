import { z } from "zod";
// Mensagens de validação em português para a pessoa entender o que corrigir.
z.config(z.locales.pt());
const text = z.string().trim().max(2000),
  id = z.string().uuid(),
  optionalId = z.union([id, z.literal("")]);
const n = z.number().finite().nonnegative().max(1e9),
  positive = n.positive(),
  count = positive.int().max(100000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    "Data inválida",
  );
const unit = z.enum([
  "un",
  "m",
  "cm",
  "mm",
  "kg",
  "g",
  "L",
  "mL",
  "barra",
  "pacote",
  "chapa",
  "min",
  "h",
]);
const inventory = {
  id: optionalId,
  name: text.min(2),
  sku: text.min(1),
  category: text,
  stock: n,
  minimum: n,
  unit,
  cost: n,
  notes: text,
};
const material = z
  .object({
    ...inventory,
    supplierId: optionalId,
    lastPrice: n.default(0),
    lastPurchase: z.string().default(""),
  })
  .strict();
const part = z
  .object({
    ...inventory,
    materialId: id,
    length: positive,
    width: n,
    height: n,
    diameter: n,
  })
  .strict();
const ingredient = z
  .object({
    kind: z.enum(["material", "part"]),
    itemId: id,
    quantity: positive,
  })
  .strict();
const product = z
  .object({
    ...inventory,
    description: text,
    species: text,
    size: text,
    image: z
      .string()
      .max(6000000)
      .refine(
        (v) =>
          !v ||
          v.startsWith("/images/") ||
          /^https:\/\//.test(v) ||
          /^data:image\/(png|jpeg|webp);base64,/.test(v),
        "Imagem inválida",
      ),
    price: n,
    active: z.boolean(),
    online: z.boolean(),
    labor: n,
    overhead: n,
    extra: n,
    recipe: z.array(ingredient).max(100),
    tablePrices: z.record(id, n).default({}),
  })
  .strict();
const contact = z
  .object({
    id: optionalId,
    name: text.min(2),
    phone: text,
    email: z.union([z.email(), z.literal("")]),
    document: text,
    address: text,
    city: text,
    state: text,
    zip: text,
    notes: text,
    company: text,
    priceTable: optionalId.optional(),
  })
  .strict();
const expense = z
  .object({
    id: optionalId,
    name: text.min(2),
    category: text,
    amount: positive,
    date,
    notes: text,
  })
  .strict();
const line = z.object({ productId: id, quantity: count }).strict();
export const settingsSchema = z
  .object({
    name: text.min(2),
    subtitle: text,
    phone: text,
    email: text,
    address: text,
    logo: z
      .string()
      .max(2000)
      .refine(
        (v) => !v || /^https:\/\//.test(v) || v.startsWith("/"),
        "Logo inválida",
      ),
    lossRate: n.max(90),
    taxRate: n.max(90),
    feeRate: n.max(90),
    commissionRate: n.max(90),
    defaultFreight: n,
    priceTables: z
      .array(
        z
          .object({ id, name: z.string().trim().min(1).max(60) })
          .strict(),
      )
      .max(10)
      .optional(),
  })
  .strict()
  .refine(
    (v) => v.taxRate + v.feeRate + v.commissionRate < 100,
    "Taxas combinadas devem ser menores que 100%",
  );
export const checkoutSchema = z
  .object({
    requestId: id,
    customer: contact
      .omit({ id: true, notes: true, company: true, priceTable: true })
      .extend({
      name: text.min(2),
      phone: text.min(8),
      email: z.email(),
      address: text.min(5),
      city: text.min(2),
      state: z.string().length(2),
      zip: z.string().regex(/^\d{5}-?\d{3}$/),
    }),
    items: z.array(line).min(1).max(50),
    payment: z.enum([
      "Pix",
      "Dinheiro",
      "Cartão de crédito",
      "Cartão de débito",
      "Transferência",
      "Marketplace",
      "Outro",
    ]),
    website: z.string().max(0).default(""),
  })
  .strict();
const purchaseFields = {
  materialId: id,
  supplierId: optionalId,
  quantity: positive,
  total: n,
  freight: n,
  extra: n,
  date,
  invoice: text,
  notes: text,
};
const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("saveMaterial"), data: material }),
  z.object({ type: z.literal("savePart"), data: part }),
  z.object({ type: z.literal("saveProduct"), data: product }),
  z.object({
    type: z.literal("saveContact"),
    entity: z.enum(["customers", "suppliers"]),
    data: contact,
  }),
  z.object({ type: z.literal("saveExpense"), data: expense }),
  z.object({
    type: z.literal("delete"),
    entity: z.enum([
      "materials",
      "parts",
      "products",
      "customers",
      "suppliers",
      "expenses",
    ]),
    id,
  }),
  z.object({ type: z.literal("purchase"), ...purchaseFields }),
  z.object({ type: z.literal("editPurchase"), id, ...purchaseFields }),
  z.object({ type: z.literal("deletePurchase"), id }),
  z.object({
    type: z.literal("transform"),
    materialId: id,
    used: positive,
    lost: n,
    outputs: z
      .array(z.object({ partId: id, quantity: count }).strict())
      .min(1)
      .max(100),
    date,
    responsible: text.min(1),
    notes: text,
  }),
  z.object({
    type: z.literal("loss"),
    kind: z.enum(["material", "part", "product"]),
    itemId: id,
    quantity: positive,
    reason: z.enum([
      "Corte",
      "Quebra",
      "Defeito",
      "Erro",
      "Sobra",
      "Descarte",
      "Outro",
    ]),
    date,
    responsible: text.min(1),
    notes: text,
  }),
  z.object({
    type: z.literal("production"),
    productId: id,
    quantity: count,
    date,
    deadline: date,
    responsible: text.min(1),
    priority: z.enum(["Normal", "Alta", "Urgente"]),
    orderId: optionalId,
    notes: text,
  }),
  z.object({
    type: z.literal("productionStatus"),
    id,
    status: z.enum([
      "Planejada",
      "Em andamento",
      "Pausada",
      "Concluída",
      "Cancelada",
    ]),
  }),
  z.object({
    type: z.literal("order"),
    customerId: id,
    items: z.array(line).min(1).max(50),
    date,
    deadline: date,
    discount: n,
    freight: n,
    payment: text.min(1),
    notes: text,
    /** Ausente = tabela do cliente; "" = cliente final; id = tabela. */
    priceTable: optionalId.optional(),
  }),
  z.object({
    type: z.literal("orderStatus"),
    id,
    status: z.enum([
      "Novo",
      "Aguardando produção",
      "Em produção",
      "Pronto",
      "Enviado",
      "Entregue",
      "Cancelado",
    ]),
  }),
  z.object({ type: z.literal("price"), productId: id, price: positive }),
  z.object({ type: z.literal("settings"), data: settingsSchema }),
]);
export const commandSchema = z.intersection(
  z.object({ requestId: id }),
  command,
);
export type Command = z.infer<typeof commandSchema>;
export type Checkout = z.infer<typeof checkoutSchema>;
const fieldNames: Record<string, string> = {
  name: "Nome",
  sku: "Código / SKU",
  category: "Categoria",
  stock: "Estoque",
  minimum: "Estoque mínimo",
  unit: "Unidade",
  cost: "Custo unitário",
  price: "Preço de venda",
  recipe: "Ficha técnica",
  itemId: "componente",
  quantity: "Quantidade",
  materialId: "Material",
  supplierId: "Fornecedor",
  customerId: "Cliente",
  productId: "Brinquedo",
  length: "Comprimento",
  email: "E-mail",
  image: "Foto",
  date: "Data",
  deadline: "Prazo",
  total: "Valor",
  priceTables: "Tabelas de preço",
  priceTable: "Tabela de preço",
  tablePrices: "Preços por tabela",
  items: "Itens",
  phone: "Telefone",
  address: "Endereço",
  city: "Cidade",
  state: "Estado (UF)",
  zip: "CEP",
  document: "CPF / CNPJ",
  payment: "Pagamento",
  amount: "Valor",
  responsible: "Responsável",
  used: "Madeira utilizada",
  lost: "Perda",
  outputs: "Peças produzidas",
  partId: "Peça",
  discount: "Desconto",
  freight: "Frete",
  website: "Formulário",
};
/** Mensagens mais claras para regras de formato que a pessoa precisa
 * entender (a padrão mostraria a expressão regular). */
const formatHints: Record<string, string> = {
  zip: "use 8 números, por exemplo 18000-000",
  date: "data inválida",
  deadline: "data inválida",
};
/** Transforma erros de validação em frases que a pessoa entende, por
 * exemplo "Ficha técnica, linha 3, componente: escolha um item". */
export function describeIssues(
  issues: { path: PropertyKey[]; message: string }[],
) {
  return issues
    .map((i) => {
      const parts: string[] = [];
      const last = String(i.path.at(-1) ?? "");
      i.path.forEach((key, index) => {
        if (key === "data" || key === "customer") return;
        if (typeof key === "number") parts.push("linha " + (key + 1));
        else if (index > 0 && i.path[index - 1] === "tablePrices")
          return;
        else parts.push(fieldNames[String(key)] || String(key));
      });
      const message =
        /UUID/i.test(i.message) && i.path.includes("itemId")
          ? "escolha um item da lista"
          : /UUID/i.test(i.message)
            ? "escolha uma opção da lista"
            : formatHints[last] && /padrão|pattern|formato/i.test(i.message)
              ? formatHints[last]
              : i.message;
      return (parts.length ? parts.join(", ") + ": " : "") + message;
    })
    .join("; ");
}
