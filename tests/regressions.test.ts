import { test } from "node:test";
import assert from "node:assert/strict";
import { ZodError } from "zod";
import { demoState } from "../lib/seed";
import {
  activeOrders,
  checkout,
  execute,
  needsForOrder,
  productionNeeds,
  safeNeeds,
} from "../lib/engine";
import { checkoutSchema, describeIssues } from "../lib/schemas";
import type { State } from "../lib/types";
const customer = {
  name: "Cliente Teste",
  phone: "15999999999",
  email: "cliente@example.com",
  document: "",
  address: "Rua das Aves, 123",
  city: "Sorocaba",
  state: "SP",
  zip: "18000000",
};
/** Brinquedo sem ficha técnica, sem estoque, vendido pela loja virtual. */
function orderWithoutRecipe(): State {
  let s = execute(
    demoState(),
    {
      requestId: crypto.randomUUID(),
      type: "saveProduct",
      data: {
        id: "",
        name: "Sem ficha",
        sku: "SEM-FICHA",
        category: "",
        stock: 0,
        minimum: 0,
        unit: "un",
        cost: 0,
        notes: "",
        description: "",
        species: "Calopsitas",
        size: "M",
        image: "",
        price: 20,
        active: true,
        online: true,
        labor: 0,
        overhead: 0,
        extra: 0,
        recipe: [],
        tablePrices: {},
      },
    },
    "Teste",
  );
  const product = s.products.find((p) => p.sku === "SEM-FICHA")!;
  s = checkout(s, {
    requestId: crypto.randomUUID(),
    customer,
    items: [{ productId: product.id, quantity: 2 }],
    payment: "Pix",
  }).state;
  return s;
}
test("brinquedo sem ficha em pedido aberto não derruba o planejamento", () => {
  const s = orderWithoutRecipe();
  const items = activeOrders(s).flatMap((o) => o.items);
  // O cálculo puro continua acusando o problema...
  assert.throws(() => productionNeeds(s, items), /ficha técnica/);
  // ...mas as telas recebem a mensagem em vez de uma exceção.
  const planning = safeNeeds(() => productionNeeds(s, items));
  assert.deepEqual(planning.rows, []);
  assert.match(planning.problem, /Cadastre a ficha técnica de Sem ficha/);
  const order = s.orders.at(-1)!;
  assert.match(
    safeNeeds(() => needsForOrder(s, order)).problem,
    /ficha técnica/,
  );
});
test("planejamento sem problemas devolve as linhas normalmente", () => {
  const s = demoState();
  const planning = safeNeeds(() =>
    productionNeeds(
      s,
      activeOrders(s).flatMap((o) => o.items),
    ),
  );
  assert.equal(planning.problem, "");
  assert.ok(planning.rows.length > 0);
});
test("CEP inválido no checkout vira frase em português, sem regex nem JSON", () => {
  const result = checkoutSchema.safeParse({
    requestId: crypto.randomUUID(),
    customer: { ...customer, zip: "1800" },
    items: [{ productId: crypto.randomUUID(), quantity: 1 }],
    payment: "Pix",
  });
  assert.equal(result.success, false);
  const text = describeIssues((result.error as ZodError).issues);
  assert.equal(text, "CEP: use 8 números, por exemplo 18000-000");
});
test("campos do cliente aparecem com nomes em português", () => {
  const result = checkoutSchema.safeParse({
    requestId: crypto.randomUUID(),
    customer: { ...customer, state: "São Paulo", city: "" },
    items: [{ productId: crypto.randomUUID(), quantity: 1 }],
    payment: "Pix",
  });
  const text = describeIssues((result.error as ZodError).issues);
  assert.match(text, /Cidade: /);
  assert.match(text, /Estado \(UF\): /);
  assert.doesNotMatch(text, /customer|city|state/);
});
