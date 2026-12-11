import {
  commandSchema,
  checkoutSchema,
  type Command,
  type Checkout,
} from "./schemas";
import type {
  State,
  Inventory,
  Kind,
  Product,
  Order,
  Requirement,
  Entity,
  Unit,
  Material,
  Purchase,
  Part,
  PriceTable,
  Contact,
} from "./types";
export const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n,
  );
export const number = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(n);
export const dateLabel = (s: string) =>
  s
    ? new Date(s.length === 10 ? s + "T12:00:00" : s).toLocaleDateString(
        "pt-BR",
      )
    : "—";
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const round = (v: number) =>
  Math.round((v + Number.EPSILON) * 1e6) / 1e6;
const uuid = () => crypto.randomUUID();
function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
export function item(s: State, kind: Kind, id: string): Inventory {
  const list =
    kind === "material" ? s.materials : kind === "part" ? s.parts : s.products;
  const found = list.find((v) => v.id === id);
  assert(found, "Item não encontrado.");
  return found;
}
/** Tabelas que já vêm prontas. "Cliente final" é o próprio preço de venda. */
export const DEFAULT_PRICE_TABLES: PriceTable[] = [
  { id: "00000000-0000-4000-8000-0000000000a1", name: "Atacado (compra muito)" },
  { id: "00000000-0000-4000-8000-0000000000a2", name: "Revenda (compra pouco)" },
];
/** Completa campos novos em dados salvos por versões anteriores, sem
 * remover nem alterar nada do que já existe. */
export function normalizeState(s: State): State {
  const settings = Array.isArray(s.settings?.priceTables)
    ? s.settings
    : {
        ...s.settings,
        priceTables: DEFAULT_PRICE_TABLES.map((t) => ({ ...t })),
      };
  const products = s.products.some(
    (p) => !p.tablePrices || typeof p.tablePrices !== "object",
  )
    ? s.products.map((p) =>
        p.tablePrices && typeof p.tablePrices === "object"
          ? p
          : { ...p, tablePrices: {} },
      )
    : s.products;
  return settings === s.settings && products === s.products
    ? s
    : { ...s, settings, products };
}
/** Custo de uma peça ainda sem custo próprio (nunca cortada e sem custo
 * informado): madeira de origem por cm × comprimento, mais a perda
 * estimada configurada. */
export function estimatedPartCost(s: State, p: Part) {
  const m = s.materials.find((v) => v.id === p.materialId);
  if (!m || !(m.cost > 0) || !(p.length > 0)) return 0;
  const loss = Math.min(90, Math.max(0, s.settings.lossRate || 0));
  return round((m.cost * p.length) / (1 - loss / 100));
}
/** Custo unitário usado na ficha técnica. Peças sem custo próprio usam o
 * custo estimado pela madeira de origem. */
export function componentCost(
  s: State,
  kind: "material" | "part",
  id: string,
): { cost: number; estimated: boolean } {
  const v = item(s, kind, id);
  if (kind === "part" && !(v.cost > 0)) {
    const estimate = estimatedPartCost(s, v as Part);
    if (estimate > 0) return { cost: estimate, estimated: true };
  }
  return { cost: v.cost, estimated: false };
}
export function productCost(s: State, p: Product): number {
  return round(
    p.recipe.reduce(
      (sum, r) => sum + componentCost(s, r.kind, r.itemId).cost * r.quantity,
      0,
    ) +
      p.labor +
      p.overhead +
      p.extra,
  );
}
export function priceTables(s: State): PriceTable[] {
  return s.settings.priceTables || DEFAULT_PRICE_TABLES;
}
/** Tabela de preço do cliente, se ela ainda existir. */
export function customerTable(s: State, c?: Contact) {
  return c?.priceTable
    ? priceTables(s).find((t) => t.id === c.priceTable)
    : undefined;
}
/** Preço do brinquedo na tabela; sem preço na tabela, vale o preço normal. */
export function unitPriceFor(p: Product, tableId?: string) {
  const v = tableId ? p.tablePrices?.[tableId] : 0;
  return v && v > 0 ? v : p.price;
}
export function suggestedPrice(
  cost: number,
  margin: number,
  taxes: number,
  discount = 0,
) {
  const base = 1 - (margin + taxes) / 100;
  assert(
    cost >= 0 &&
      margin >= 0 &&
      taxes >= 0 &&
      base > 0 &&
      discount >= 0 &&
      discount < 100,
    "Margem + taxas devem ser menores que 100%, e desconto menor que 100%.",
  );
  return Math.ceil((cost / base / (1 - discount / 100)) * 100) / 100;
}
export function activeOrders(s: State) {
  return s.orders
    .filter((o) => !["Cancelado", "Enviado", "Entregue"].includes(o.status))
    .sort((a, b) => a.number - b.number);
}
export function productionNeeds(
  s: State,
  lines: { productId: string; quantity: number }[],
  deductProducts = true,
): Requirement[] {
  const required = new Map<
    string,
    { kind: "part" | "material"; itemId: string; quantity: number }
  >();
  const products = new Map<string, number>();
  lines.forEach((l) =>
    products.set(l.productId, (products.get(l.productId) || 0) + l.quantity),
  );
  products.forEach((qty, id) => {
    const p = s.products.find((p) => p.id === id);
    assert(p, "Brinquedo não encontrado.");
    const toMake = deductProducts ? Math.max(0, qty - p.stock) : qty;
    if (toMake > 0)
      assert(p.recipe.length, "Cadastre a ficha técnica de " + p.name + ".");
    p.recipe.forEach((r) => {
      const key = r.kind + ":" + r.itemId;
      required.set(key, {
        ...r,
        quantity: (required.get(key)?.quantity || 0) + r.quantity * toMake,
      });
    });
  });
  const rows: Requirement[] = [...required.values()].map((r) => {
    const v = item(s, r.kind, r.itemId);
    return {
      kind: r.kind,
      itemId: v.id,
      name: v.name,
      unit: v.unit,
      required: round(r.quantity),
      available: v.stock,
      missing: round(Math.max(0, r.quantity - v.stock)),
      action: "Disponível",
    };
  });
  const raw = new Map<string, number>();
  rows
    .filter((r) => r.kind === "material")
    .forEach((r) => raw.set(r.itemId, r.required));
  rows
    .filter((r) => r.kind === "part" && r.missing > 0)
    .forEach((r) => {
      const p = s.parts.find((p) => p.id === r.itemId)!;
      raw.set(
        p.materialId,
        (raw.get(p.materialId) || 0) +
          (p.length * r.missing) / (1 - s.settings.lossRate / 100),
      );
    });
  for (const r of rows)
    if (r.missing > 0) {
      if (r.kind === "material") r.action = "Comprar";
      else {
        const p = s.parts.find((p) => p.id === r.itemId)!;
        r.action =
          item(s, "material", p.materialId).stock + 1e-6 >=
          (raw.get(p.materialId) || 0)
            ? "Produzir"
            : "Comprar";
      }
    }
  raw.forEach((qty, id) => {
    const direct = rows.find((r) => r.kind === "material" && r.itemId === id);
    const v = item(s, "material", id);
    if (direct) {
      direct.required = round(qty);
      direct.missing = round(Math.max(0, qty - v.stock));
      direct.action = direct.missing ? "Comprar" : "Disponível";
    } else
      rows.push({
        kind: "material",
        itemId: id,
        name: v.name,
        unit: v.unit,
        required: round(qty),
        available: v.stock,
        missing: round(Math.max(0, qty - v.stock)),
        action: qty > v.stock ? "Comprar" : "Disponível",
      });
  });
  return rows;
}
/** Versão para telas: em vez de lançar (o que derrubaria a página inteira),
 * devolve a mensagem do problema, por exemplo um brinquedo sem ficha
 * técnica em um pedido aberto. */
export function safeNeeds(compute: () => Requirement[]): {
  rows: Requirement[];
  problem: string;
} {
  try {
    return { rows: compute(), problem: "" };
  } catch (e) {
    return {
      rows: [],
      problem:
        e instanceof Error ? e.message : "Não foi possível calcular.",
    };
  }
}
export function needsForOrder(s: State, o: Order) {
  // Reservas FIFO dos produtos acabados para pedidos anteriores.
  const copy = structuredClone(s);
  for (const older of activeOrders(s).filter((a) => a.number < o.number))
    for (const line of older.items) {
      const p = copy.products.find((p) => p.id === line.productId)!;
      p.stock = Math.max(0, p.stock - line.quantity);
    }
  return productionNeeds(copy, o.items);
}
function move(
  s: State,
  kind: Kind,
  id: string,
  qty: number,
  reason: string,
  originId: string,
  date: string,
  actor: string,
) {
  const v = item(s, kind, id);
  assert(v.stock + qty >= -1e-6, "Estoque insuficiente: " + v.name);
  assert(
    v.unit !== "un" || Number.isInteger(qty),
    "Quantidade de unidades deve ser inteira.",
  );
  v.stock = round(Math.max(0, v.stock + qty));
  s.movements.push({
    id: uuid(),
    kind,
    itemId: id,
    name: v.name,
    quantity: qty,
    unit: v.unit,
    unitCost: v.cost,
    balance: v.stock,
    reason,
    originId,
    date,
    responsible: actor,
  });
}
function addStock(
  s: State,
  kind: Kind,
  id: string,
  qty: number,
  totalCost: number,
  originId: string,
  date: string,
  actor: string,
  reason: string,
) {
  const v = item(s, kind, id);
  v.cost = round((v.stock * v.cost + totalCost) / (v.stock + qty));
  move(s, kind, id, qty, reason, originId, date, actor);
}
type PurchaseInput = Omit<Purchase, "id" | "unitCost">;
function applyPurchase(s: State, c: PurchaseInput, op: string, actor: string) {
  const v = s.materials.find((v) => v.id === c.materialId);
  assert(v, "Material não encontrado.");
  assert(
    !c.supplierId || s.suppliers.some((v) => v.id === c.supplierId),
    "Fornecedor inválido.",
  );
  const total = c.total + c.freight + c.extra;
  const cost = round(total / c.quantity);
  addStock(s, "material", v.id, c.quantity, total, op, c.date, actor, "Compra");
  v.lastPrice = cost;
  v.lastPurchase = c.date;
  s.purchases.push({
    materialId: c.materialId,
    supplierId: c.supplierId,
    quantity: c.quantity,
    total: c.total,
    freight: c.freight,
    extra: c.extra,
    date: c.date,
    invoice: c.invoice,
    notes: c.notes,
    id: op,
    unitCost: cost,
  });
}
/** A compra só pode ser corrigida enquanto o material dela não foi consumido
 * depois (corte, produção, perda ou venda). Assim o custo médio volta
 * exatamente ao que seria sem ela. */
export function canEditPurchase(s: State, purchaseId: string) {
  const p = s.purchases.find((v) => v.id === purchaseId);
  if (!p) return false;
  const index = s.movements.findIndex(
    (m) =>
      m.originId === purchaseId &&
      m.itemId === p.materialId &&
      m.reason === "Compra",
  );
  if (index < 0) return false;
  return s.movements
    .slice(index + 1)
    .every(
      (m) =>
        m.itemId !== p.materialId ||
        m.reason === "Compra" ||
        m.reason === "Correção de compra",
    );
}
function undoPurchase(s: State, purchaseId: string, op: string, actor: string) {
  const p = s.purchases.find((v) => v.id === purchaseId);
  assert(p, "Compra não encontrada.");
  assert(
    canEditPurchase(s, purchaseId),
    "Esta compra não pode mais ser alterada: o material já foi usado depois dela (corte, produção, perda ou venda). Registre uma perda ou uma nova compra para acertar o estoque.",
  );
  const v = item(s, "material", p.materialId) as Material;
  const paid = p.total + p.freight + p.extra;
  const remaining = round(v.stock - p.quantity);
  assert(remaining >= -1e-6, "Estoque insuficiente para desfazer a compra.");
  if (remaining > 1e-6)
    v.cost = round(Math.max(0, (v.stock * v.cost - paid) / remaining));
  else {
    const before = s.movements.findIndex(
      (m) => m.originId === purchaseId && m.reason === "Compra",
    );
    const previous = s.movements
      .slice(0, before)
      .reverse()
      .find((m) => m.itemId === v.id);
    v.cost = previous ? previous.unitCost : 0;
  }
  move(
    s,
    "material",
    v.id,
    -p.quantity,
    "Correção de compra",
    op,
    today(),
    actor,
  );
  s.purchases = s.purchases.filter((v) => v.id !== purchaseId);
  const last = s.purchases
    .filter((v) => v.materialId === p.materialId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  v.lastPrice = last ? last.unitCost : 0;
  v.lastPurchase = last ? last.date : "";
}
function ensureReference(s: State, entity: Entity, id: string) {
  let used = false;
  if (entity === "materials")
    used =
      s.parts.some((p) => p.materialId === id) ||
      s.products.some((p) =>
        p.recipe.some((r) => r.kind === "material" && r.itemId === id),
      ) ||
      s.purchases.some((p) => p.materialId === id);
  if (entity === "parts")
    used = s.products.some((p) =>
      p.recipe.some((r) => r.kind === "part" && r.itemId === id),
    );
  if (entity === "products")
    used =
      s.orders.some((o) => o.items.some((i) => i.productId === id)) ||
      s.productions.some((p) => p.productId === id);
  if (entity === "customers") used = s.orders.some((o) => o.customerId === id);
  if (entity === "suppliers")
    used =
      s.materials.some((m) => m.supplierId === id) ||
      s.purchases.some((p) => p.supplierId === id);
  if (["materials", "parts", "products"].includes(entity))
    used = used || s.movements.some((m) => m.itemId === id);
  assert(
    !used,
    "Este cadastro tem vínculos ou histórico e não pode ser excluído.",
  );
}
export function canChangeUnit(s: State, id: string) {
  return (
    !s.parts.some((p) => p.materialId === id) &&
    !s.products.some((p) => p.recipe.some((r) => r.itemId === id)) &&
    !s.movements.some(
      (m) =>
        m.itemId === id &&
        (m.reason === "Transformação" || m.reason.startsWith("Produção")),
    )
  );
}

function save(
  s: State,
  entity: Entity,
  data: Record<string, unknown>,
  actor: string,
) {
  const list = s[entity] as unknown as Record<string, unknown>[];
  const existing = list.find((v) => v.id === data.id);
  const value: Record<string, unknown> = { ...data, id: data.id || uuid() };
  if (["materials", "parts", "products"].includes(entity)) {
    assert(
      !list.some((v) => v.sku === data.sku && v.id !== data.id),
      "Este código já está cadastrado.",
    );
    assert(
      data.unit !== "un" || Number.isInteger(data.stock),
      "Estoque em unidades deve ser inteiro.",
    );
    if (existing) {
      if (existing.unit !== data.unit) {
        assert(
          entity === "materials" && canChangeUnit(s, String(existing.id)),
          "A unidade não pode mudar: este material já foi usado em peças, fichas técnicas, cortes ou produções.",
        );
        s.movements.forEach((m) => {
          if (m.itemId === existing.id) m.unit = data.unit as Unit;
        });
      }
      Object.assign(value, { stock: existing.stock, cost: existing.cost });
      if (entity === "materials")
        Object.assign(value, {
          lastPrice: existing.lastPrice,
          lastPurchase: existing.lastPurchase,
        });
    }
  }
  if (existing) {
    const newCost = Number(data.cost);
    const costChanged =
      ["materials", "parts", "products"].includes(entity) &&
      Number.isFinite(newCost) &&
      Math.abs(newCost - Number(existing.cost)) > 1e-9;
    Object.assign(existing, value);
    if (costChanged) {
      // Corrige o custo do que está em estoque daqui pra frente. Vendas,
      // produções e cortes já registrados guardam o custo da época.
      existing.cost = round(newCost);
      const kind =
        entity === "materials"
          ? "material"
          : entity === "parts"
            ? "part"
            : "product";
      move(
        s,
        kind,
        String(existing.id),
        0,
        "Ajuste de custo",
        String(existing.id),
        today(),
        actor,
      );
    }
  } else {
    list.push(value);
    if (
      ["materials", "parts", "products"].includes(entity) &&
      Number(data.stock) > 0
    ) {
      const kind =
        entity === "materials"
          ? "material"
          : entity === "parts"
            ? "part"
            : "product";
      const stock = Number(value.stock);
      value.stock = 0;
      move(
        s,
        kind,
        String(value.id),
        stock,
        "Saldo inicial",
        String(value.id),
        today(),
        actor,
      );
    }
  }
}
function createOrder(
  s: State,
  input: Omit<Extract<Command, { type: "order" }>, "type" | "requestId">,
  source: "painel" | "loja",
): Order {
  const customer = s.customers.find((v) => v.id === input.customerId);
  assert(customer, "Cliente não encontrado.");
  // A loja virtual sempre usa o preço de cliente final.
  const { priceTable: chosen, ...data } = input;
  const table =
    source !== "painel"
      ? undefined
      : chosen === undefined
        ? customerTable(s, customer)
        : priceTables(s).find((t) => t.id === chosen);
  assert(
    source !== "painel" || !chosen || table,
    "Tabela de preço não encontrada.",
  );
  const quantities = new Map<string, number>();
  input.items.forEach((l) =>
    quantities.set(
      l.productId,
      (quantities.get(l.productId) || 0) + l.quantity,
    ),
  );
  const lines = [...quantities].map(([productId, quantity]) => {
    const p = s.products.find((p) => p.id === productId);
    assert(
      p && p.active && (source !== "loja" || p.online),
      "Brinquedo indisponível.",
    );
    return {
      productId,
      quantity,
      unitPrice: unitPriceFor(p, table?.id),
      name: p.name,
    };
  });
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0);
  assert(input.discount <= subtotal, "Desconto maior que o subtotal.");
  assert(input.deadline >= input.date, "Prazo anterior à data do pedido.");
  const order: Order = {
    ...data,
    priceTable: table?.name || "",
    id: uuid(),
    number: Math.max(1000, ...s.orders.map((o) => o.number)) + 1,
    items: lines,
    total: Math.round((subtotal - input.discount + input.freight) * 100) / 100,
    status: "Novo",
    source,
    sold: false,
  };
  s.orders.push(order);
  return order;
}
export function execute(
  previous: State,
  input: unknown,
  actor = "Demonstração",
): State {
  const c = commandSchema.parse(input);
  if (previous.audit.some((a) => a.id === c.requestId)) return previous;
  const s = normalizeState(structuredClone(previous));
  const op = uuid();
  switch (c.type) {
    case "saveMaterial":
      assert(
        !c.data.supplierId ||
          s.suppliers.some((v) => v.id === c.data.supplierId),
        "Fornecedor inválido.",
      );
      save(s, "materials", c.data, actor);
      break;
    case "savePart":
      {
        const existing = s.parts.find((p) => p.id === c.data.id);
        if (
          existing &&
          (existing.stock > 0 ||
            s.products.some((p) =>
              p.recipe.some(
                (r) => r.kind === "part" && r.itemId === existing.id,
              ),
            ))
        )
          assert(
            existing.materialId === c.data.materialId &&
              existing.length === c.data.length,
            "Peça em estoque ou em ficha técnica não pode mudar de origem/comprimento. Crie uma nova peça.",
          );
      }
      assert(
        item(s, "material", c.data.materialId).unit === "cm",
        "Peças de madeira exigem material em cm.",
      );
      assert(c.data.unit === "un", "Peças usam unidade un.");
      save(s, "parts", c.data, actor);
      break;
    case "saveProduct": {
      c.data.tablePrices = Object.fromEntries(
        Object.entries(c.data.tablePrices || {}).filter(([, v]) => v > 0),
      );
      const seen = new Set<string>();
      c.data.recipe.forEach((r) => {
        const v = item(s, r.kind, r.itemId);
        assert(
          v.unit !== "un" || Number.isInteger(r.quantity),
          "Componentes em unidades precisam de quantidade inteira.",
        );
        const key = r.kind + r.itemId;
        assert(!seen.has(key), "Componente duplicado na ficha técnica.");
        seen.add(key);
      });
      assert(c.data.unit === "un", "Brinquedos usam unidade un.");
      save(s, "products", c.data, actor);
      break;
    }
    case "saveContact":
      assert(
        c.entity === "customers" ||
          !c.data.priceTable,
        "Tabela de preço vale só para clientes.",
      );
      assert(
        !c.data.priceTable ||
          priceTables(s).some((t) => t.id === c.data.priceTable),
        "Tabela de preço não encontrada.",
      );
      save(s, c.entity, c.data, actor);
      break;
    case "saveExpense":
      save(s, "expenses", c.data, actor);
      break;
    case "delete":
      ensureReference(s, c.entity, c.id);
      assert(
        s[c.entity].some((v) => v.id === c.id),
        "Cadastro não encontrado.",
      );
      (s[c.entity] as { id: string }[]) = (
        s[c.entity] as { id: string }[]
      ).filter((v) => v.id !== c.id);
      break;
    case "purchase":
      applyPurchase(s, c, op, actor);
      break;
    case "editPurchase": {
      const { id: purchaseId, ...data } = c;
      undoPurchase(s, purchaseId, op, actor);
      applyPurchase(s, data, op, actor);
      break;
    }
    case "deletePurchase":
      undoPurchase(s, c.id, op, actor);
      break;
    case "transform": {
      const v = item(s, "material", c.materialId);
      assert(v.unit === "cm", "Transformação de madeira usa cm.");
      const seen = new Set<string>();
      const outputs = c.outputs.map((o) => {
        const p = s.parts.find((p) => p.id === o.partId);
        assert(p && p.materialId === v.id, "Peça incompatível com a madeira.");
        assert(!seen.has(p.id), "Peça duplicada.");
        seen.add(p.id);
        return { ...o, length: p.length };
      });
      const useful = outputs.reduce((n, o) => n + o.length * o.quantity, 0);
      assert(
        Math.abs(useful + c.lost - c.used) < 0.001,
        "Comprimento das peças + perda deve ser igual à madeira utilizada.",
      );
      assert(useful > 0, "Nenhuma saída útil.");
      const totalCost = v.cost * c.used;
      const lostCost = v.cost * c.lost;
      const costPerCm = totalCost / useful;
      move(
        s,
        "material",
        v.id,
        -c.used,
        "Transformação",
        op,
        c.date,
        c.responsible,
      );
      const outs = outputs.map((o) => {
        const unitCost = round(o.length * costPerCm);
        addStock(
          s,
          "part",
          o.partId,
          o.quantity,
          o.quantity * unitCost,
          op,
          c.date,
          c.responsible,
          "Corte de madeira",
        );
        return { partId: o.partId, quantity: o.quantity, unitCost };
      });
      s.transformations.push({ ...c, id: op, totalCost, outputs: outs });
      if (c.lost)
        s.losses.push({
          id: uuid(),
          kind: "material",
          itemId: v.id,
          quantity: c.lost,
          cost: lostCost,
          reason: "Corte",
          date: c.date,
          responsible: c.responsible,
          notes: c.notes,
          transformationId: op,
          percentage: (c.lost / c.used) * 100,
        });
      break;
    }
    case "loss": {
      const cost = item(s, c.kind, c.itemId).cost * c.quantity;
      move(
        s,
        c.kind,
        c.itemId,
        -c.quantity,
        "Perda: " + c.reason,
        op,
        c.date,
        c.responsible,
      );
      s.losses.push({ ...c, id: op, cost });
      break;
    }
    case "production":
      assert(
        s.products.some((p) => p.id === c.productId),
        "Brinquedo inválido.",
      );
      assert(
        !c.orderId ||
          s.orders.some(
            (o) => o.id === c.orderId && !o.sold && o.status !== "Cancelado",
          ),
        "Pedido inválido.",
      );
      assert(c.deadline >= c.date, "Prazo anterior à produção.");
      s.productions.push({ ...c, id: op, status: "Planejada", cost: 0 });
      break;
    case "productionStatus": {
      const p = s.productions.find((p) => p.id === c.id);
      assert(p, "Produção não encontrada.");
      assert(
        !["Concluída", "Cancelada"].includes(p.status),
        "Esta produção já foi encerrada.",
      );
      if (c.status === "Concluída") {
        const product = s.products.find((v) => v.id === p.productId)!;
        assert(product.recipe.length, "Cadastre a ficha técnica primeiro.");
        const cost = productCost(s, product) * p.quantity;
        for (const r of product.recipe)
          move(
            s,
            r.kind,
            r.itemId,
            -r.quantity * p.quantity,
            "Produção de " + product.name,
            p.id,
            today(),
            p.responsible,
          );
        addStock(
          s,
          "product",
          product.id,
          p.quantity,
          cost,
          p.id,
          today(),
          p.responsible,
          "Produção concluída",
        );
        p.cost = cost;
      }
      p.status = c.status;
      break;
    }
    case "order":
      createOrder(s, c, "painel");
      break;
    case "orderStatus": {
      const o = s.orders.find((o) => o.id === c.id);
      assert(o, "Pedido não encontrado.");
      assert(
        o.status !== "Cancelado" && o.status !== "Entregue",
        "Pedido encerrado.",
      );
      if (o.sold) {
        assert(
          c.status === "Entregue" && o.status === "Enviado",
          "Pedido enviado aceita somente confirmação de entrega.",
        );
        o.status = c.status;
        break;
      }
      assert(c.status !== "Entregue", "Envie o pedido antes de entregar.");
      if (["Pronto", "Enviado"].includes(c.status)) {
        const copy = structuredClone(s);
        for (const older of activeOrders(s).filter((a) => a.number < o.number))
          for (const l of older.items) {
            const p = copy.products.find((p) => p.id === l.productId)!;
            p.stock = Math.max(0, p.stock - l.quantity);
          }
        for (const l of o.items)
          assert(
            item(copy, "product", l.productId).stock >= l.quantity,
            "Estoque insuficiente considerando reservas anteriores.",
          );
      }
      if (c.status === "Enviado") {
        const subtotal = o.items.reduce(
          (n, l) => n + l.quantity * l.unitPrice,
          0,
        );
        const netCents = Math.round((subtotal - o.discount) * 100);
        let allocatedCents = 0;
        for (const [index, l] of o.items.entries()) {
          const v = item(s, "product", l.productId);
          const cost = v.cost * l.quantity;
          const cents =
            index === o.items.length - 1
              ? netCents - allocatedCents
              : Math.round(
                  l.quantity *
                    l.unitPrice *
                    (1 - (subtotal ? o.discount / subtotal : 0)) *
                    100,
                );
          allocatedCents += cents;
          const revenue = cents / 100;
          move(
            s,
            "product",
            l.productId,
            -l.quantity,
            "Venda • pedido #" + o.number,
            o.id,
            today(),
            actor,
          );
          const taxes =
            (revenue *
              (s.settings.taxRate +
                s.settings.feeRate +
                s.settings.commissionRate)) /
            100;
          s.sales.push({
            id: uuid(),
            orderId: o.id,
            productId: l.productId,
            name: l.name,
            quantity: l.quantity,
            revenue,
            cost,
            profit: round(revenue - cost - taxes),
            date: today(),
            customerId: o.customerId,
            payment: o.payment,
          });
        }
        o.sold = true;
      }
      o.status = c.status;
      break;
    }
    case "price": {
      const p = s.products.find((p) => p.id === c.productId);
      assert(p, "Brinquedo não encontrado.");
      p.price = c.price;
      break;
    }
    case "settings":
      // Versões antigas da tela não enviam as tabelas: mantém as atuais.
      s.settings = {
        ...c.data,
        priceTables: c.data.priceTables ?? priceTables(s),
      };
      break;
  }
  s.audit.push({
    id: c.requestId,
    action: c.type,
    date: new Date().toISOString(),
    actor,
  });
  return s;
}
export function checkout(
  previous: State,
  input: unknown,
): { state: State; order: Order } {
  const c: Checkout = checkoutSchema.parse(input);
  const existing = previous.orders.find(
    (o) => o.notes === "checkout:" + c.requestId,
  );
  if (existing) return { state: previous, order: existing };
  const s = normalizeState(structuredClone(previous));
  const customerId = uuid();
  s.customers.push({
    ...c.customer,
    id: customerId,
    notes: "Pedido recebido na loja virtual",
    company: "",
  });
  const order = createOrder(
    s,
    {
      customerId,
      items: c.items,
      date: today(),
      deadline: today(),
      discount: 0,
      freight: s.settings.defaultFreight,
      payment: c.payment,
      notes: "checkout:" + c.requestId,
    },
    "loja",
  );
  s.audit.push({
    id: c.requestId,
    action: "checkout",
    date: new Date().toISOString(),
    actor: "Loja virtual",
  });
  return { state: s, order };
}
export function inventoryValue(s: State) {
  return [...s.materials, ...s.parts, ...s.products].reduce(
    (n, i) => n + i.stock * i.cost,
    0,
  );
}
export function metrics(s: State, month = today().slice(0, 7)) {
  const sales = s.sales.filter((v) => v.date.startsWith(month));
  const expenses = s.expenses.filter((v) => v.date.startsWith(month));
  return {
    revenue: sales.reduce((n, v) => n + v.revenue, 0),
    profit:
      sales.reduce((n, v) => n + v.profit, 0) -
      expenses.reduce((n, v) => n + v.amount, 0) -
      s.losses
        .filter((v) => v.date.startsWith(month) && !v.transformationId)
        .reduce((n, v) => n + v.cost, 0),
    orders: s.orders.filter(
      (v) => v.date.startsWith(month) && v.status !== "Cancelado",
    ).length,
    quantity: sales.reduce((n, v) => n + v.quantity, 0),
    inventory: inventoryValue(s),
    productions: s.productions.filter(
      (v) => !["Concluída", "Cancelada"].includes(v.status),
    ).length,
    loss: s.losses
      .filter((v) => v.date.startsWith(month))
      .reduce((n, v) => n + v.cost, 0),
  };
}
