/**
 * Cópia de segurança dos dados do ateliê. Só lê o estado: nada aqui grava
 * ou altera os dados da loja.
 */
import type { State } from "./types";

type Cell = string | number;
export type Sheet = { name: string; rows: Record<string, Cell>[] };

/** "2026-12-29" ou "2026-12-29T10:00:00Z" → "29/12/2026". */
function date(value: string | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value || "";
}
const yes = (v: boolean) => (v ? "Sim" : "Não");
const kindName = {
  material: "Matéria-prima",
  part: "Peça",
  product: "Brinquedo",
};

/** Monta as abas da planilha, com nomes no lugar dos códigos internos. */
export function backupSheets(s: State): Sheet[] {
  const byId = <T extends { id: string }>(list: T[]) =>
    new Map(list.map((v) => [v.id, v]));
  const materials = byId(s.materials),
    parts = byId(s.parts),
    products = byId(s.products),
    customers = byId(s.customers),
    suppliers = byId(s.suppliers),
    orders = byId(s.orders);
  const tables = s.settings.priceTables || [];
  const itemName = (kind: string, id: string) =>
    (kind === "material"
      ? materials.get(id)
      : kind === "part"
        ? parts.get(id)
        : products.get(id)
    )?.name || "(removido)";
  const contact = (c: State["customers"][number]) => ({
    Nome: c.name,
    "Telefone / WhatsApp": c.phone,
    "E-mail": c.email,
    "CPF / CNPJ": c.document,
    Empresa: c.company,
    Endereço: c.address,
    Cidade: c.city,
    UF: c.state,
    CEP: c.zip,
  });

  return [
    {
      name: "Resumo",
      rows: [
        { Informação: "Loja", Valor: s.settings.name },
        {
          Informação: "Cópia gerada em",
          Valor: new Date().toLocaleString("pt-BR"),
        },
        { Informação: "Brinquedos", Valor: s.products.length },
        { Informação: "Matérias-primas", Valor: s.materials.length },
        { Informação: "Peças", Valor: s.parts.length },
        { Informação: "Clientes", Valor: s.customers.length },
        { Informação: "Fornecedores", Valor: s.suppliers.length },
        { Informação: "Compras", Valor: s.purchases.length },
        { Informação: "Pedidos", Valor: s.orders.length },
        { Informação: "Produções", Valor: s.productions.length },
        { Informação: "Despesas", Valor: s.expenses.length },
      ],
    },
    {
      name: "Brinquedos",
      rows: s.products.map((p) => ({
        Nome: p.name,
        Código: p.sku,
        "Categoria / linha": p.category,
        "Ave indicada": p.species,
        Tamanho: p.size,
        "Preço de venda (R$)": p.price,
        ...Object.fromEntries(
          tables.map((t) => [
            `Preço ${t.name} (R$)`,
            p.tablePrices?.[t.id] || "",
          ]),
        ),
        Estoque: p.stock,
        "Estoque mínimo": p.minimum,
        "Custo unitário (R$)": p.cost,
        "Mão de obra (R$)": p.labor,
        "Custo fixo proporcional (R$)": p.overhead,
        "Embalagem e outros (R$)": p.extra,
        Ativo: yes(p.active),
        "Na loja virtual": yes(p.online),
        Descrição: p.description,
        Foto: p.image.startsWith("data:") ? "(foto enviada)" : p.image,
        Observações: p.notes,
      })),
    },
    {
      name: "Ficha técnica",
      rows: s.products.flatMap((p) =>
        p.recipe.map((r) => {
          const item =
            r.kind === "part" ? parts.get(r.itemId) : materials.get(r.itemId);
          return {
            Brinquedo: p.name,
            Tipo: r.kind === "part" ? "Peça" : "Matéria-prima",
            Item: item?.name || "(removido)",
            Quantidade: r.quantity,
            Unidade: item?.unit || "",
          };
        }),
      ),
    },
    {
      name: "Matérias-primas",
      rows: s.materials.map((m) => ({
        Nome: m.name,
        Código: m.sku,
        Categoria: m.category,
        Unidade: m.unit,
        Estoque: m.stock,
        "Estoque mínimo": m.minimum,
        "Custo unitário (R$)": m.cost,
        "Fornecedor principal": suppliers.get(m.supplierId)?.name || "",
        "Último preço (R$)": m.lastPrice,
        "Última compra": date(m.lastPurchase),
        Observações: m.notes,
      })),
    },
    {
      name: "Peças",
      rows: s.parts.map((p) => ({
        Nome: p.name,
        Código: p.sku,
        Categoria: p.category,
        "Madeira de origem": materials.get(p.materialId)?.name || "",
        "Comprimento (cm)": p.length,
        "Largura (cm)": p.width,
        "Altura (cm)": p.height,
        "Diâmetro (cm)": p.diameter,
        Estoque: p.stock,
        "Estoque mínimo": p.minimum,
        "Custo unitário (R$)": p.cost,
        Observações: p.notes,
      })),
    },
    {
      name: "Clientes",
      rows: s.customers.map((c) => ({
        ...contact(c),
        "Tabela de preço":
          tables.find((t) => t.id === c.priceTable)?.name || "Cliente final",
        Observações: c.notes,
      })),
    },
    {
      name: "Fornecedores",
      rows: s.suppliers.map((c) => ({ ...contact(c), Observações: c.notes })),
    },
    {
      name: "Compras",
      rows: s.purchases.map((p) => ({
        Data: date(p.date),
        Material: materials.get(p.materialId)?.name || "(removido)",
        Fornecedor: suppliers.get(p.supplierId)?.name || "",
        Quantidade: p.quantity,
        Unidade: materials.get(p.materialId)?.unit || "",
        "Valor dos materiais (R$)": p.total,
        "Frete (R$)": p.freight,
        "Outros custos (R$)": p.extra,
        "Custo por unidade (R$)": p.unitCost,
        "Número da nota": p.invoice,
        Observações: p.notes,
      })),
    },
    {
      name: "Pedidos",
      rows: s.orders.map((o) => ({
        Número: o.number,
        Data: date(o.date),
        Prazo: date(o.deadline),
        Cliente: customers.get(o.customerId)?.name || "",
        Situação: o.status,
        Origem: o.source === "loja" ? "Loja virtual" : "Painel",
        Pagamento: o.payment,
        "Tabela de preço": o.priceTable || "Cliente final",
        "Desconto (R$)": o.discount,
        "Frete (R$)": o.freight,
        "Total (R$)": o.total,
        Observações: o.notes.startsWith("checkout:") ? "" : o.notes,
      })),
    },
    {
      name: "Itens dos pedidos",
      rows: s.orders.flatMap((o) =>
        o.items.map((i) => ({
          Pedido: o.number,
          Brinquedo: i.name || products.get(i.productId)?.name || "",
          Quantidade: i.quantity,
          "Preço unitário (R$)": i.unitPrice,
          "Subtotal (R$)": Math.round(i.unitPrice * i.quantity * 100) / 100,
        })),
      ),
    },
    {
      name: "Produções",
      rows: s.productions.map((p) => ({
        Data: date(p.date),
        Brinquedo: products.get(p.productId)?.name || "(removido)",
        Quantidade: p.quantity,
        Situação: p.status,
        Prioridade: p.priority,
        Responsável: p.responsible,
        Prazo: date(p.deadline),
        Pedido: orders.get(p.orderId)?.number || "",
        "Custo (R$)": p.cost,
        Observações: p.notes,
      })),
    },
    {
      name: "Transformações",
      rows: s.transformations.map((t) => ({
        Data: date(t.date),
        Madeira: materials.get(t.materialId)?.name || "(removido)",
        "Madeira usada (cm)": t.used,
        "Perda (cm)": t.lost,
        "Peças geradas": t.outputs
          .map((o) => `${o.quantity}× ${parts.get(o.partId)?.name || "?"}`)
          .join("; "),
        "Custo total (R$)": t.totalCost,
        Responsável: t.responsible,
        Observações: t.notes,
      })),
    },
    {
      name: "Perdas",
      rows: s.losses.map((l) => ({
        Data: date(l.date),
        Tipo: kindName[l.kind],
        Item: itemName(l.kind, l.itemId),
        Quantidade: l.quantity,
        Motivo: l.reason,
        "Custo (R$)": l.cost,
        Responsável: l.responsible,
        Observações: l.notes,
      })),
    },
    {
      name: "Vendas",
      rows: s.sales.map((v) => ({
        Data: date(v.date),
        Pedido: orders.get(v.orderId)?.number || "",
        Brinquedo: v.name,
        Quantidade: v.quantity,
        "Faturamento (R$)": v.revenue,
        "Custo (R$)": v.cost,
        "Lucro (R$)": v.profit,
        Cliente: customers.get(v.customerId)?.name || "",
        Pagamento: v.payment,
      })),
    },
    {
      name: "Despesas",
      rows: s.expenses.map((e) => ({
        Data: date(e.date),
        Despesa: e.name,
        Categoria: e.category,
        "Valor (R$)": e.amount,
        Observações: e.notes,
      })),
    },
    {
      name: "Movimentações",
      rows: s.movements.map((m) => ({
        Data: date(m.date),
        Tipo: kindName[m.kind],
        Item: m.name,
        Quantidade: m.quantity,
        Unidade: m.unit,
        "Custo unitário (R$)": m.unitCost,
        "Saldo depois": m.balance,
        Motivo: m.reason,
        Responsável: m.responsible,
      })),
    },
  ];
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const stamp = () => new Date().toLocaleDateString("sv-SE");

/** Planilha Excel com uma aba para cada parte do sistema. */
export async function downloadBackupXlsx(s: State) {
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  for (const sheet of backupSheets(s)) {
    const ws = book.addWorksheet(sheet.name);
    const keys = sheet.rows.length
      ? Object.keys(sheet.rows[0])
      : ["Nada cadastrado ainda"];
    ws.columns = keys.map((k) => ({
      header: k,
      key: k,
      width: Math.min(
        50,
        Math.max(
          k.length + 2,
          ...sheet.rows.map((r) => String(r[k] ?? "").length + 2),
        ),
      ),
    }));
    sheet.rows.forEach((r) => ws.addRow(r));
    for (const k of keys)
      if (k.includes("(R$)")) ws.getColumn(k).numFmt = '"R$" #,##0.00';
    const head = ws.getRow(1);
    head.font = { bold: true, color: { argb: "FFFFFFFF" } };
    head.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF293F32" },
    };
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }
  const buffer = await book.xlsx.writeBuffer();
  save(
    new Blob([new Uint8Array(buffer)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `bicou-brincou-copia-${stamp()}.xlsx`,
  );
}

/** Arquivo técnico completo, usado para restaurar os dados se preciso. */
export function downloadBackupJson(s: State) {
  const file = {
    sistema: "Bicou Brincou",
    geradoEm: new Date().toISOString(),
    dados: s,
  };
  save(
    new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }),
    `bicou-brincou-copia-tecnica-${stamp()}.json`,
  );
}
