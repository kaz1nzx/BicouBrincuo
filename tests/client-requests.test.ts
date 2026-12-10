import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState, sid } from "../lib/seed";
import {
  execute,
  checkout,
  productCost,
  componentCost,
  estimatedPartCost,
  normalizeState,
  today,
  DEFAULT_PRICE_TABLES,
} from "../lib/engine";
import { describeIssues, commandSchema } from "../lib/schemas";
import type { State } from "../lib/types";
const command = (s: State, c: Record<string, unknown>) =>
  execute(s, { ...c, requestId: crypto.randomUUID() }, "Teste");
const atacado = DEFAULT_PRICE_TABLES[0].id;
/** Estado como estava salvo antes desta versão: sem tabelas de preço. */
function legacyState(): State {
  const s = demoState() as unknown as Record<string, unknown> & State;
  const { priceTables: _, ...settings } = s.settings;
  void _;
  s.settings = settings as State["settings"];
  s.products = s.products.map((p) => {
    const { tablePrices: __, ...rest } = p;
    void __;
    return rest as State["products"][number];
  });
  return s;
}
test("dados antigos são completados sem perder nada", () => {
  const old = legacyState();
  const n = normalizeState(structuredClone(old));
  assert.equal(n.settings.priceTables.length, 2);
  assert.deepEqual(n.products[0].tablePrices, {});
  assert.equal(n.purchases.length, old.purchases.length);
  assert.equal(n.materials.length, old.materials.length);
  assert.equal(n.movements.length, old.movements.length);
  assert.equal(n.settings.name, old.settings.name);
  // Uma operação qualquer sobre o estado antigo funciona e preserva tudo.
  const after = command(old, {
    type: "saveExpense",
    data: {
      id: "",
      name: "Luz",
      category: "Custos fixos",
      amount: 10,
      date: today(),
      notes: "",
    },
  });
  assert.equal(after.purchases.length, old.purchases.length);
  assert.equal(after.expenses.length, old.expenses.length + 1);
});
test("peça sem custo usa custo estimado pela madeira na ficha", () => {
  const s = demoState();
  const wood = s.materials.find((m) => m.id === sid(10))!;
  wood.cost = 0.1; // R$ 0,10 por cm
  s.settings.lossRate = 10;
  const part = s.parts.find((p) => p.id === sid(20))!; // 5 cm
  part.cost = 0;
  assert.equal(estimatedPartCost(s, part), 0.555556);
  assert.deepEqual(componentCost(s, "part", part.id), {
    cost: 0.555556,
    estimated: true,
  });
  // Peça com custo real (de corte) mantém o custo real.
  part.cost = 0.4;
  assert.deepEqual(componentCost(s, "part", part.id), {
    cost: 0.4,
    estimated: false,
  });
  // Madeira sem custo: sem estimativa, a peça continua zerada.
  part.cost = 0;
  wood.cost = 0;
  assert.equal(componentCost(s, "part", part.id).cost, 0);
});
test("custo da ficha considera a estimativa da peça", () => {
  const s = demoState();
  s.materials.find((m) => m.id === sid(10))!.cost = 0.1;
  s.settings.lossRate = 0;
  const p = s.products[0];
  const before = productCost(s, p);
  const line = p.recipe.find((r) => r.itemId === sid(20))!;
  const part = s.parts.find((v) => v.id === sid(20))!;
  const oldCost = part.cost;
  part.cost = 0;
  // 5 cm × R$ 0,10 = R$ 0,50 por peça no lugar do custo antigo.
  assert.equal(
    Math.round(productCost(s, p) * 1e4) / 1e4,
    Math.round((before - oldCost * line.quantity + 0.5 * line.quantity) * 1e4) /
      1e4,
  );
});
test("pedido do painel usa a tabela de preço do cliente", () => {
  let s = demoState();
  const customer = s.customers[0];
  s = command(s, {
    type: "saveContact",
    entity: "customers",
    data: { ...customer, priceTable: atacado },
  });
  const product = s.products.find((p) => p.id === sid(30))!;
  s = command(s, {
    type: "saveProduct",
    data: { ...product, tablePrices: { [atacado]: 30 } },
  });
  const base = s.products.find((p) => p.id === sid(30))!.price;
  const order = {
    type: "order",
    customerId: customer.id,
    items: [{ productId: sid(30), quantity: 2 }],
    date: today(),
    deadline: today(),
    discount: 0,
    freight: 0,
    payment: "Pix",
    notes: "",
  };
  const a = command(s, order);
  const created = a.orders.at(-1)!;
  assert.equal(created.items[0].unitPrice, 30);
  assert.equal(created.total, 60);
  assert.equal(created.priceTable, DEFAULT_PRICE_TABLES[0].name);
  // Escolher "cliente final" só neste pedido.
  const b = command(s, { ...order, priceTable: "" });
  assert.equal(b.orders.at(-1)!.items[0].unitPrice, base);
  // Tabela sem preço do brinquedo cai no preço normal.
  const c = command(s, { ...order, priceTable: DEFAULT_PRICE_TABLES[1].id });
  assert.equal(c.orders.at(-1)!.items[0].unitPrice, base);
});
test("loja virtual nunca usa tabela de atacado", () => {
  const s = demoState();
  s.products.find((p) => p.id === sid(30))!.tablePrices = { [atacado]: 1 };
  const input = {
    requestId: crypto.randomUUID(),
    customer: {
      name: "Cliente Teste",
      phone: "15999999999",
      email: "teste@example.com",
      document: "",
      address: "Rua das Aves, 1",
      city: "Sorocaba",
      state: "SP",
      zip: "18000000",
    },
    items: [{ productId: sid(30), quantity: 1 }],
    payment: "Pix",
  };
  const r = checkout(s, input);
  assert.equal(
    r.order.items[0].unitPrice,
    s.products.find((p) => p.id === sid(30))!.price,
  );
  assert.throws(() =>
    checkout(s, {
      ...input,
      requestId: crypto.randomUUID(),
      customer: { ...input.customer, priceTable: atacado },
    }),
  );
});
test("salvar configurações sem tabelas mantém as tabelas atuais", () => {
  let s = demoState();
  s = command(s, {
    type: "settings",
    data: {
      ...s.settings,
      priceTables: [{ id: atacado, name: "Atacadão" }],
    },
  });
  const { priceTables: _, ...rest } = s.settings;
  void _;
  s = command(s, { type: "settings", data: { ...rest, name: "Bicou" } });
  assert.deepEqual(s.settings.priceTables, [{ id: atacado, name: "Atacadão" }]);
  assert.equal(s.settings.name, "Bicou");
});
test("tabela inexistente no cliente é recusada", () => {
  const s = demoState();
  assert.throws(
    () =>
      command(s, {
        type: "saveContact",
        entity: "customers",
        data: { ...s.customers[0], priceTable: crypto.randomUUID() },
      }),
    /Tabela de preço não encontrada/,
  );
});
test("erro de componente sem item vira frase em português", () => {
  const r = commandSchema.safeParse({
    requestId: crypto.randomUUID(),
    type: "saveProduct",
    data: {
      ...demoState().products[0],
      recipe: [{ kind: "part", itemId: "", quantity: 1 }],
    },
  });
  assert.equal(r.success, false);
  if (!r.success)
    assert.match(
      describeIssues(r.error.issues),
      /Ficha técnica, linha 1, componente: escolha um item da lista/,
    );
});
