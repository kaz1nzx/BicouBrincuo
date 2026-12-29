"use client";
import { useState } from "react";
import { Pencil, Trash2, Search, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useStore } from "./provider";
import { FormHelp } from "./guide";
import {
  SectionHeader,
  Fields,
  Modal,
  FormFooter,
  Empty,
  Badge,
  submit,
  NumberInput,
  FormError,
  categoryOptions,
  type Field,
  type Values,
} from "./ui";
import {
  money,
  number,
  productCost,
  componentCost,
  estimatedPartCost,
  priceTables,
  today,
  dateLabel,
  canChangeUnit,
} from "@/lib/engine";
import { friendlyError, readJson } from "@/lib/client-errors";
import type { Entity, Ingredient, Part, Product } from "@/lib/types";
const names: Record<Entity, [string, string, string]> = {
  materials: [
    "Matérias-primas",
    "Os ingredientes para dar vida às suas ideias.",
    "Novo material",
  ],
  parts: ["Peças", "Madeira transformada, pronta para criar.", "Nova peça"],
  products: [
    "Brinquedos",
    "Sua coleção, custos e disponibilidade em um só lugar.",
    "Novo brinquedo",
  ],
  customers: [
    "Clientes",
    "Quem confia no carinho do seu trabalho.",
    "Novo cliente",
  ],
  suppliers: [
    "Fornecedores",
    "Os parceiros que fazem parte do seu ateliê.",
    "Novo fornecedor",
  ],
  expenses: [
    "Custos",
    "Despesas do ateliê, sem perder nenhum detalhe.",
    "Nova despesa",
  ],
};
export function RecipeEditor({
  recipe,
  onChange,
}: {
  recipe: Ingredient[];
  onChange: (r: Ingredient[]) => void;
}) {
  const { state } = useStore();
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "pt-BR");
  const lists = {
    part: state.parts.slice().sort(byName),
    material: state.materials.slice().sort(byName),
  };
  const update = (i: number, change: Partial<Ingredient>) =>
    onChange(recipe.map((v, j) => (i === j ? { ...v, ...change } : v)));
  return (
    <div className="recipe-editor">
      <div className="card-title">
        <h3>Ficha técnica</h3>
        <button
          className="btn small"
          type="button"
          onClick={() =>
            onChange([
              ...recipe,
              {
                kind: state.parts.length ? "part" : "material",
                itemId: "",
                quantity: 1,
              },
            ])
          }
        >
          + Componente
        </button>
      </div>
      <p className="muted">
        <b>Peça</b> = madeira cortada (cadastrada em Peças).{" "}
        <b>Material</b> = matéria-prima usada direto, como corda em metros,
        ganchos, etiquetas e embalagem. Cadastre a embalagem aqui ou em custos
        adicionais, uma única vez.
      </p>
      {recipe.map((r, i) => {
        const list = lists[r.kind];
        const chosen = list.find((v) => v.id === r.itemId);
        const taken = new Set(
          recipe
            .filter((v, j) => j !== i && v.kind === r.kind)
            .map((v) => v.itemId),
        );
        const price = chosen ? componentCost(state, r.kind, chosen.id) : null;
        const origin =
          r.kind === "part" && chosen
            ? state.materials.find(
                (m) => m.id === (chosen as Part).materialId,
              )
            : undefined;
        return (
          <div className="recipe-row" key={i}>
            <select
              aria-label="Tipo de componente"
              className="recipe-kind"
              value={r.kind}
              onChange={(e) =>
                update(i, {
                  kind: e.target.value as Ingredient["kind"],
                  itemId: "",
                })
              }
            >
              <option value="part">Peça</option>
              <option value="material">Material</option>
            </select>
            <select
              aria-label="Componente"
              className="recipe-item"
              required
              value={r.itemId}
              onChange={(e) => update(i, { itemId: e.target.value })}
            >
              <option value="">
                {r.kind === "part"
                  ? "Escolha a peça…"
                  : "Escolha o material…"}
              </option>
              {list
                .filter((v) => !taken.has(v.id))
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.unit})
                  </option>
                ))}
            </select>
            <NumberInput
              aria-label="Quantidade do componente"
              min={0.001}
              integer={chosen?.unit === "un"}
              required
              value={r.quantity}
              onValueChange={(q) => update(i, { quantity: q === "" ? 0 : q })}
            />
            <button
              aria-label="Remover componente"
              type="button"
              className="icon-btn danger recipe-remove"
              onClick={() => onChange(recipe.filter((_, j) => j !== i))}
            >
              <Trash2 size={17} />
            </button>
            {chosen && price ? (
              <small
                className={"recipe-info" + (price.cost > 0 ? "" : " warning")}
              >
                {price.cost > 0 ? (
                  <>
                    {money(price.cost)} / {chosen.unit} ×{" "}
                    {number(Number(r.quantity) || 0)} ={" "}
                    <b>{money(price.cost * (Number(r.quantity) || 0))}</b>
                    {price.estimated
                      ? " • custo estimado pela madeira " +
                        (origin ? "“" + origin.name + "”" : "") +
                        " (ainda sem corte registrado)"
                      : ""}
                  </>
                ) : r.kind === "part" ? (
                  <>
                    Sem custo: a madeira de origem
                    {origin ? " “" + origin.name + "”" : ""} ainda está sem
                    custo. Registre a compra dela em Compras, ou informe o
                    custo na própria peça.
                  </>
                ) : (
                  <>
                    Sem custo: registre a compra deste material em Compras ou
                    informe o custo no cadastro dele.
                  </>
                )}
              </small>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
/** Mostra, enquanto a pessoa preenche, quanto o brinquedo custa e quanto
 * sobra de lucro no preço de venda informado. */
function ProfitPreview({
  values,
  recipe,
}: {
  values: Values;
  recipe: Ingredient[];
}) {
  const { state } = useStore();
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const materials = recipe.reduce((sum, r) => {
    const list = r.kind === "part" ? state.parts : state.materials;
    const found = list.find((v) => v.id === r.itemId);
    return (
      sum +
      (found
        ? componentCost(state, r.kind, found.id).cost * num(r.quantity)
        : 0)
    );
  }, 0);
  const labor = num(values.labor),
    overhead = num(values.overhead),
    extra = num(values.extra),
    price = num(values.price);
  const cost = materials + labor + overhead + extra;
  const rates =
    state.settings.taxRate +
    state.settings.feeRate +
    state.settings.commissionRate;
  const taxes = (price * rates) / 100;
  const profit = price - cost - taxes;
  return (
    <div className="calculation profit-preview">
      <span>Materiais e peças da ficha</span>
      <b>{money(materials)}</b>
      <span>Mão de obra + custo fixo + embalagem</span>
      <b>{money(labor + overhead + extra)}</b>
      <span>Custo total por brinquedo</span>
      <strong>{money(cost)}</strong>
      <span>Preço de venda</span>
      <b>{money(price)}</b>
      {rates ? (
        <>
          <span>Impostos, taxas e comissão ({number(rates)}%)</span>
          <b>− {money(taxes)}</b>
        </>
      ) : null}
      <span>Lucro estimado por brinquedo</span>
      <strong className={profit < 0 ? "negative" : ""}>
        {money(profit)}
        {price > 0 ? " (" + number((profit / price) * 100) + "% do preço)" : ""}
      </strong>
      <small>
        O lucro é calculado sozinho: preço de venda − custo total − taxas. Não
        precisa digitar. Para descobrir o preço a partir da margem que você
        quer, use o Simulador de preço.
      </small>
    </div>
  );
}
export function EntityPage({
  entity,
  initialCreate = false,
  initialSearch = "",
}: {
  entity: Entity;
  initialCreate?: boolean;
  initialSearch?: string;
}) {
  const { state, run, busy, demo } = useStore();
  const [search, setSearch] = useState(initialSearch),
    [editing, setEditing] = useState<Values | null>(
      initialCreate ? defaults(entity) : null,
    ),
    [recipe, setRecipe] = useState<Ingredient[]>([]),
    [deleting, setDeleting] = useState<string | null>(null),
    [history, setHistory] = useState<string | null>(null),
    [category, setCategory] = useState(""),
    [deleteError, setDeleteError] = useState(""),
    [formError, setFormError] = useState(""),
    [uploading, setUploading] = useState(false);
  const tables = priceTables(state);
  const categories = categoryOptions(
    state[entity] as unknown as { category?: string }[],
  );
  function defaults(e: Entity): Values {
    const base = {
      id: "",
      name: "",
      sku: "",
      category: "",
      notes: "",
      stock: 0,
      minimum: 0,
      unit: "un",
      cost: 0,
    };
    return e === "materials"
      ? { ...base, unit: "cm", supplierId: "", lastPrice: 0, lastPurchase: "" }
      : e === "parts"
        ? {
            ...base,
            materialId: "",
            length: 5,
            width: 0,
            height: 0,
            diameter: 0,
          }
        : e === "products"
          ? {
              ...base,
              description: "",
              species: "Calopsitas",
              size: "M",
              image: "",
              price: 0,
              active: true,
              online: true,
              labor: 0,
              overhead: 0,
              extra: 0,
            }
          : e === "expenses"
            ? {
                id: "",
                name: "",
                category: "Custos fixos",
                amount: 0,
                date: today(),
                notes: "",
              }
            : {
                id: "",
                name: "",
                phone: "",
                email: "",
                document: "",
                address: "",
                city: "",
                state: "",
                zip: "",
                notes: "",
                company: "",
              };
  }
  const contact = entity === "customers" || entity === "suppliers",
    inventory = !contact && entity !== "expenses";
  const fields: Field[] = [
    { key: "name", label: "Nome", required: true },
    ...(inventory
      ? [
          { key: "sku", label: "Código / SKU", required: true },
          {
            key: "category",
            label:
              entity === "products" ? "Categoria / linha" : "Categoria",
            type: "category" as const,
            options: categories,
          },
          {
            key: "unit",
            label: "Unidade",
            type: "select" as const,
            required: true,
            disabled:
              entity !== "materials" ||
              (Boolean(editing?.id) &&
                !canChangeUnit(state, String(editing?.id))),
            hint:
              entity === "materials" &&
              editing?.id &&
              !canChangeUnit(state, String(editing.id))
                ? "Unidade travada: este material já foi usado em peças, fichas técnicas, cortes ou produções."
                : undefined,
            options: [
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
            ].map((v) => ({ value: v, label: v })),
          },
          {
            key: "stock",
            label: editing?.id ? "Estoque atual" : "Estoque inicial",
            type: "number" as const,
            disabled: Boolean(editing?.id),
            hint: editing?.id
              ? "Altere o saldo por compras, produção ou perdas."
              : undefined,
          },
          { key: "minimum", label: "Estoque mínimo", type: "number" as const },
          {
            key: "cost",
            label: editing?.id
              ? "Custo unitário atual (R$)"
              : "Custo unitário inicial (R$)",
            type: "number" as const,
            hint:
              entity === "parts"
                ? "Normalmente fica 0: o custo da peça vem do corte da madeira (Transformação). Enquanto não houver corte, a ficha técnica usa um custo estimado pela madeira de origem × comprimento." +
                  (editing?.id
                    ? " Só preencha se quiser fixar um custo manualmente."
                    : "")
                : editing?.id
                  ? "Corrija se ficou errado ou zerado. Vale para o estoque atual daqui pra frente; vendas e produções já feitas não mudam."
                  : "Quanto custou cada unidade do estoque inicial. Se deixar 0, o custo fica zerado.",
          },
        ]
      : []),
    ...(entity === "materials"
      ? [
          {
            key: "supplierId",
            label: "Fornecedor principal",
            type: "select" as const,
            options: state.suppliers.map((v) => ({
              value: v.id,
              label: v.name,
            })),
          },
        ]
      : []),
    ...(entity === "parts"
      ? [
          {
            key: "materialId",
            label: "Madeira de origem (em cm)",
            type: "select" as const,
            required: true,
            options: state.materials
              .filter((v) => v.unit === "cm")
              .map((v) => ({ value: v.id, label: v.name })),
          },
          ...["length", "width", "height", "diameter"].map((key, i) => ({
            key,
            label: [
              "Comprimento (cm)",
              "Largura (cm)",
              "Altura (cm)",
              "Diâmetro (cm)",
            ][i],
            type: "number" as const,
            required: i === 0,
            min: i === 0 ? 0.001 : 0,
          })),
        ]
      : []),
    ...(entity === "products"
      ? [
          {
            key: "price",
            label: "Preço de venda — cliente final (R$)",
            type: "number" as const,
            required: true,
          },
          ...tables.map((t) => ({
            key: "tp:" + t.id,
            label: "Preço " + t.name + " (R$)",
            type: "number" as const,
            hint: "Deixe 0 para usar o preço de cliente final.",
          })),
          {
            key: "species",
            label: "Ave indicada",
            type: "select" as const,
            options: [
              "Calopsitas",
              "Periquitos",
              "Agapornis",
              "Papagaios",
              "Araras",
              "Ring Necks",
              "Pequenas aves",
              "Médias aves",
              "Grandes aves",
            ].map((v) => ({ value: v, label: v })),
          },
          { key: "size", label: "Tamanho" },
          { key: "image", label: "URL da foto" },
          {
            key: "labor",
            label: "Mão de obra por unidade (R$)",
            type: "number" as const,
          },
          {
            key: "overhead",
            label: "Custo fixo proporcional (R$)",
            type: "number" as const,
            hint: "A parte do aluguel, luz, internet etc. que cabe a cada brinquedo. Use 0 se você já lança esses gastos em Despesas.",
          },
          {
            key: "extra",
            label: "Embalagem e outros por unidade (R$)",
            type: "number" as const,
            hint: "Ex.: saquinho, etiqueta, cartão ou o frete que você paga sem cobrar do cliente.",
          },
          {
            key: "active",
            label: "Brinquedo ativo",
            type: "checkbox" as const,
          },
          {
            key: "online",
            label: "Exibir na loja virtual",
            type: "checkbox" as const,
          },
          { key: "description", label: "Descrição", type: "textarea" as const },
        ]
      : []),
    ...(contact
      ? [
          { key: "phone", label: "Telefone / WhatsApp" },
          { key: "email", label: "E-mail", type: "email" as const },
          { key: "document", label: "CPF / CNPJ (opcional)" },
          { key: "company", label: "Empresa" },
          ...(entity === "customers"
            ? [
                {
                  key: "priceTable",
                  label: "Tabela de preço",
                  type: "select" as const,
                  emptyLabel: "Cliente final (preço de venda)",
                  options: tables.map((t) => ({ value: t.id, label: t.name })),
                  hint: "Os pedidos deste cliente no painel usam os preços desta tabela. Crie e renomeie tabelas em Configurações.",
                },
              ]
            : []),
          { key: "address", label: "Endereço" },
          { key: "city", label: "Cidade" },
          { key: "state", label: "Estado (UF)" },
          { key: "zip", label: "CEP" },
        ]
      : []),
    ...(entity === "expenses"
      ? [
          {
            key: "category",
            label: "Categoria",
            type: "category" as const,
            options: categories,
          },
          {
            key: "amount",
            label: "Valor (R$)",
            type: "number" as const,
            required: true,
            min: 0.01,
          },
          { key: "date", label: "Data", type: "date" as const, required: true },
        ]
      : []),
    { key: "notes", label: "Observações", type: "textarea" },
  ];
  const hasCategory = inventory || entity === "expenses";
  const rows = (state[entity] as unknown as Record<string, unknown>[]).filter(
    (v) =>
      (!category ||
        String(v.category || "").trim().toLocaleLowerCase("pt-BR") ===
          category.toLocaleLowerCase("pt-BR")) &&
      [v.name, v.sku, v.category, v.phone].some((x) =>
        String(x || "")
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
  );
  function open(row?: Record<string, unknown>) {
    const values = row
      ? (Object.fromEntries(
          Object.entries(row).filter(([, v]) => typeof v !== "object"),
        ) as Values)
      : defaults(entity);
    if (entity === "products") {
      const prices = (row?.tablePrices || {}) as Record<string, number>;
      for (const t of tables) values["tp:" + t.id] = prices[t.id] || 0;
    }
    setEditing(values);
    setRecipe((row?.recipe as Ingredient[]) || []);
    setFormError("");
  }
  async function save() {
    if (!editing) return;
    const data: Values = {};
    const tablePrices: Record<string, number> = {};
    for (const [key, value] of Object.entries(editing)) {
      if (key.startsWith("tp:")) {
        if (Number(value) > 0) tablePrices[key.slice(3)] = Number(value);
      } else data[key] = value;
    }
    if (typeof data.category === "string") {
      // Usa a grafia já cadastrada: "metais" vira "Metais".
      const typed = data.category.trim();
      data.category =
        categories.find(
          (c) =>
            c.value.toLocaleLowerCase("pt-BR") ===
            typed.toLocaleLowerCase("pt-BR"),
        )?.value || typed;
    }
    if (entity === "customers" && !data.priceTable) delete data.priceTable;
    setFormError("");
    try {
      await run(
        entity === "customers" || entity === "suppliers"
          ? { type: "saveContact", entity, data }
          : {
              type:
                entity === "materials"
                  ? "saveMaterial"
                  : entity === "parts"
                    ? "savePart"
                    : entity === "products"
                      ? "saveProduct"
                      : "saveExpense",
              data:
                entity === "products"
                  ? { ...data, recipe, tablePrices }
                  : data,
            },
      );
      setEditing(null);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Erro ao salvar.");
    }
  }
  return (
    <>
      <SectionHeader
        title={names[entity][0]}
        description={names[entity][1]}
        action={() => open()}
        actionLabel={names[entity][2]}
      />
      <div className="toolbar">
        <div className="search-input">
          <Search size={17} />
          <input
            aria-label="Buscar cadastros"
            placeholder="Buscar por nome ou código…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {hasCategory && categories.length ? (
          <select
            aria-label="Filtrar por categoria"
            className="category-filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        ) : null}
        <span className="muted">
          {rows.length} {rows.length === 1 ? "cadastro" : "cadastros"}
        </span>
      </div>
      {!rows.length ? (
        <Empty />
      ) : entity === "products" ? (
        <div className="product-grid">
          {rows.map((r) => {
            const p = r as unknown as Product;
            const cost = productCost(state, p);
            return (
              <article className="product-card" key={p.id}>
                <div className="product-image">
                  <img
                    src={p.image || "/images/balanco.svg"}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                  />
                  <Badge tone={p.active ? "wood" : "neutral"}>
                    {p.active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <div className="product-body">
                  <small>
                    {p.sku} · {p.species}
                  </small>
                  <h3>{p.name}</h3>
                  <div className="product-prices">
                    <strong>{money(p.price)}</strong>
                    <span>{p.stock} em estoque</span>
                  </div>
                  {tables
                    .filter((t) => p.tablePrices?.[t.id] > 0)
                    .map((t) => (
                      <div className="product-cost" key={t.id}>
                        <span>{t.name}</span>
                        <b>{money(p.tablePrices[t.id])}</b>
                      </div>
                    ))}
                  <div className="product-cost">
                    <span>Custo da ficha</span>
                    <b>{money(cost)}</b>
                  </div>
                  <div className="product-cost">
                    <span>Margem teórica</span>
                    <b>{p.price ? number((1 - cost / p.price) * 100) : "0"}%</b>
                  </div>
                  <footer>
                    <button className="btn small" onClick={() => open(r)}>
                      <Pencil size={15} />
                      Editar / ficha
                    </button>
                    <button
                      className="icon-btn danger"
                      aria-label={"Excluir " + p.name}
                      onClick={() => setDeleting(p.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </footer>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="panel data-list">
          <div className="list-head">
            <span>
              {contact ? "Nome" : entity === "expenses" ? "Despesa" : "Item"}
            </span>
            <span>{inventory ? "Estoque" : contact ? "Contato" : "Data"}</span>
            <span>
              {inventory ? "Custo unitário" : contact ? "Cidade" : "Valor"}
            </span>
            <span>Ações</span>
          </div>
          {rows.map((r) => (
            <div className="list-row" key={String(r.id)}>
              <div>
                <strong>{String(r.name)}</strong>
                <small>
                  {[
                    r.sku || r.company || r.email || "",
                    inventory || entity === "expenses" ? r.category : "",
                  ]
                    .filter(Boolean)
                    .map(String)
                    .join(" • ")}
                </small>
                {entity === "customers" && r.priceTable ? (
                  <Badge tone="wood">
                    {tables.find((t) => t.id === r.priceTable)?.name ||
                      "Tabela removida"}
                  </Badge>
                ) : null}
              </div>
              <div>
                {inventory ? (
                  <>
                    <strong>
                      {number(Number(r.stock))}{" "}
                      <small className="inline">{String(r.unit)}</small>
                    </strong>
                    <Badge
                      tone={
                        Number(r.stock) <= Number(r.minimum) ? "coral" : "sage"
                      }
                    >
                      {Number(r.stock) <= Number(r.minimum)
                        ? "Estoque baixo"
                        : "Em dia"}
                    </Badge>
                  </>
                ) : contact ? (
                  <span>{String(r.phone) || "Sem telefone"}</span>
                ) : (
                  dateLabel(String(r.date))
                )}
              </div>
              <div>
                {entity === "parts" &&
                !(Number(r.cost) > 0) &&
                estimatedPartCost(state, r as unknown as Part) > 0 ? (
                  <>
                    <strong>
                      {money(estimatedPartCost(state, r as unknown as Part))}
                    </strong>
                    <small>estimado pela madeira</small>
                  </>
                ) : (
                  <strong>
                    {inventory
                      ? money(Number(r.cost))
                      : contact
                        ? String(r.city) || "—"
                        : money(Number(r.amount))}
                  </strong>
                )}
              </div>
              <div className="row-actions">
                {contact ? (
                  <button
                    className="icon-btn"
                    onClick={() => setHistory(String(r.id))}
                    aria-label="Ver histórico"
                  >
                    <ArrowUpRight size={17} />
                  </button>
                ) : null}
                <button
                  className="icon-btn"
                  onClick={() => open(r)}
                  aria-label={"Editar " + r.name}
                >
                  <Pencil size={17} />
                </button>
                <button
                  className="icon-btn danger"
                  onClick={() => setDeleting(String(r.id))}
                  aria-label={"Excluir " + r.name}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing ? (
        <Modal
          title={editing.id ? "Editar cadastro" : names[entity][2]}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={submit(save)}>
            <FormHelp topic={entity} />
            <Fields fields={fields} values={editing} onChange={setEditing} />
            {entity === "products" ? (
              <>
                <label className="upload-label">
                  Enviar foto do brinquedo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={async (e) => {
                      const input = e.currentTarget;
                      const file = input.files?.[0];
                      if (!file) return;
                      setFormError("");
                      setUploading(true);
                      try {
                        if (file.size > 4_000_000)
                          throw new Error("Foto deve ter até 4 MB.");
                        const image = demo
                          ? await new Promise<string>((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onload = () =>
                                resolve(String(reader.result));
                              reader.onerror = () =>
                                reject(new Error("Não foi possível ler a foto."));
                              reader.readAsDataURL(file);
                            })
                          : await (async () => {
                              const data = new FormData();
                              data.append("file", file);
                              const response = await fetch("/api/admin/image", {
                                method: "POST",
                                body: data,
                              });
                              return (await readJson<{ url: string }>(response))
                                .url;
                            })();
                        setEditing((v) => (v ? { ...v, image } : v));
                      } catch (err) {
                        setFormError(friendlyError(err, "Erro no envio."));
                      } finally {
                        setUploading(false);
                        // Permite escolher o mesmo arquivo de novo.
                        input.value = "";
                      }
                    }}
                  />
                  {uploading ? <small>Enviando foto…</small> : null}
                </label>
                <RecipeEditor recipe={recipe} onChange={setRecipe} />
                <ProfitPreview values={editing} recipe={recipe} />
              </>
            ) : null}
            <FormError message={formError} />
            <FormFooter
              busy={busy || uploading}
              onClose={() => setEditing(null)}
            />
          </form>
        </Modal>
      ) : null}
      {deleting ? (
        <Modal
          title="Excluir cadastro?"
          onClose={() => {
            setDeleting(null);
            setDeleteError("");
          }}
        >
          <p>
            Cadastros com movimentações ou vínculos são preservados para manter
            o histórico.
          </p>
          <FormError message={deleteError} title="Não foi possível excluir." />
          <div className="form-footer">
            <button
              className="btn"
              onClick={() => {
                setDeleting(null);
                setDeleteError("");
              }}
            >
              Voltar
            </button>
            <button
              className="btn danger-btn"
              disabled={busy}
              onClick={async () => {
                try {
                  setDeleteError("");
                  await run({ type: "delete", entity, id: deleting });
                  setDeleting(null);
                } catch (e) {
                  setDeleteError(
                    e instanceof Error ? e.message : "Erro ao excluir.",
                  );
                }
              }}
            >
              Excluir
            </button>
          </div>
        </Modal>
      ) : null}
      {history ? (
        <Modal title="Histórico" onClose={() => setHistory(null)}>
          {entity === "customers"
            ? state.orders
                .filter((o) => o.customerId === history)
                .map((o) => (
                  <Link
                    className="history-link"
                    key={o.id}
                    href={"/painel/pedidos/" + o.id}
                  >
                    Pedido #{o.number}
                    <b>{money(o.total)}</b>
                  </Link>
                ))
            : state.purchases
                .filter((p) => p.supplierId === history)
                .map((p) => (
                  <div className="history-link" key={p.id}>
                    {dateLabel(p.date)}
                    <b>{money(p.total + p.freight + p.extra)}</b>
                  </div>
                ))}
          {(
            entity === "customers"
              ? !state.orders.some((o) => o.customerId === history)
              : !state.purchases.some((p) => p.supplierId === history)
          ) ? (
            <p className="muted">
              {entity === "customers"
                ? "Nenhum pedido deste cliente ainda."
                : "Nenhuma compra deste fornecedor ainda."}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </>
  );
}
