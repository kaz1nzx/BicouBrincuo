import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState, emptyState } from "../lib/seed";
import { backupSheets } from "../lib/backup";

test("cópia de segurança não altera os dados", () => {
  const s = demoState();
  const before = structuredClone(s);
  backupSheets(s);
  assert.deepEqual(s, before);
});

test("cópia de segurança traz todos os cadastros, com nomes no lugar dos códigos", () => {
  const s = demoState();
  const sheets = Object.fromEntries(
    backupSheets(s).map((v) => [v.name, v.rows]),
  );
  assert.equal(sheets["Brinquedos"].length, s.products.length);
  assert.equal(sheets["Matérias-primas"].length, s.materials.length);
  assert.equal(sheets["Peças"].length, s.parts.length);
  assert.equal(sheets["Clientes"].length, s.customers.length);
  assert.equal(sheets["Pedidos"].length, s.orders.length);
  assert.equal(
    sheets["Ficha técnica"].length,
    s.products.reduce((n, p) => n + p.recipe.length, 0),
  );
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
  for (const [name, rows] of Object.entries(sheets))
    for (const row of rows)
      for (const value of Object.values(row))
        assert.doesNotMatch(
          String(value),
          uuid,
          `código interno na aba ${name}`,
        );
  const peça = sheets["Peças"][0];
  assert.equal(
    peça["Madeira de origem"],
    s.materials.find((m) => m.id === s.parts[0].materialId)?.name,
  );
});

test("cópia de segurança de um ateliê vazio não quebra", () => {
  const sheets = backupSheets(emptyState());
  assert.ok(sheets.length > 10);
  assert.ok(sheets.every((v) => Array.isArray(v.rows)));
});
