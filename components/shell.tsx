"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  LayoutDashboard,
  Layers,
  ShoppingBag,
  Scissors,
  Package,
  ClipboardList,
  Users,
  Truck,
  BarChart3,
  Settings,
  Store,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  Plus,
  ChevronRight,
  ChevronLeft,
  Coins,
  TriangleAlert,
  CircleHelp,
} from "lucide-react";
import { Brand } from "./ui";
import { AccountMenu } from "./account";
import { HelpCenter, ScreenHint, Tour, markSeen, readSeen } from "./guide";
import {
  mainTour,
  screenKey,
  screenTours,
  type TourStep,
} from "./guide-content";
import { useStore } from "./provider";
import { browserClient } from "@/lib/supabase/client";
import { activeOrders } from "@/lib/engine";
export const links = [
  { name: "Visão geral", path: "", icon: LayoutDashboard },
  { name: "Matérias-primas", path: "materiais", icon: Layers },
  { name: "Compras", path: "compras", icon: ShoppingBag },
  { name: "Peças", path: "pecas", icon: Package },
  { name: "Transformação", path: "transformacao", icon: Scissors },
  { name: "Perdas", path: "perdas", icon: TriangleAlert },
  { name: "Brinquedos", path: "brinquedos", icon: Package },
  { name: "Ficha técnica", path: "ficha-tecnica", icon: ClipboardList },
  { name: "Produção", path: "producao", icon: Scissors },
  { name: "Estoque", path: "estoque", icon: Layers },
  { name: "Pedidos", path: "pedidos", icon: ClipboardList },
  { name: "Clientes", path: "clientes", icon: Users },
  { name: "Vendas", path: "vendas", icon: Coins },
  { name: "Fornecedores", path: "fornecedores", icon: Truck },
  { name: "Custos", path: "custos", icon: Coins },
  { name: "Precificação", path: "precificacao", icon: Coins },
  { name: "Relatórios", path: "relatorios", icon: BarChart3 },
  { name: "Loja virtual", path: "loja-virtual", icon: Store },
  { name: "Configurações", path: "configuracoes", icon: Settings },
];
/** Preferência visual do menu recolhido; fica só neste navegador, separada dos dados da loja. */
const COLLAPSED_KEY = "bicou-brincou-menu-recolhido";
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    router = useRouter();
  const { state, loading, error, message, demo, clearError } = useStore();
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(""),
    [notices, setNotices] = useState(false),
    [actions, setActions] = useState(false),
    [leaving, setLeaving] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [tour, setTour] = useState<{ steps: TourStep[]; main: boolean } | null>(
      null,
    ),
    [help, setHelp] = useState(false);
  const screen = screenKey(path),
    screenSteps = screenTours[screen];
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } catch {
      /* Navegador sem armazenamento: menu aberto. */
    }
  }, []);
  // Primeira entrada no painel: oferece o passeio guiado (pode ser pulado).
  useEffect(() => {
    if (loading || readSeen().tour) return;
    const timer = window.setTimeout(
      () => setTour({ steps: mainTour, main: true }),
      600,
    );
    return () => window.clearTimeout(timer);
  }, [loading]);
  const closeTour = useCallback(() => {
    setTour((t) => {
      if (t?.main) {
        markSeen("tour");
        markSeen("screens", "");
      }
      return null;
    });
    setOpen(false);
  }, []);
  const tourMenu = useCallback((v: boolean) => setOpen(v), []);
  const startTour = (steps: TourStep[], main = false) => {
    setHelp(false);
    setOpen(false);
    setTour({ steps, main });
  };
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
    } catch {
      /* Preferência não salva; vale até recarregar. */
    }
  };
  const logout = async () => {
    setLeaving(true);
    try {
      if (!demo) await browserClient().auth.signOut();
    } catch {
      /* Sem rede: a sessão local é removida mesmo assim. */
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };
  const errorRef = useRef<HTMLDivElement>(null);
  // Ao trocar de tela, fecha painéis flutuantes e some com o aviso de uma
  // operação anterior (ele não se refere à nova tela).
  useEffect(() => {
    setOpen(false);
    setNotices(false);
    setActions(false);
    setSearch("");
    clearError();
  }, [path, clearError]);
  // Falhas de ações fora de formulários (status de pedido/produção, preço)
  // aparecem no topo; rola até o aviso para a pessoa não perdê-lo.
  useEffect(() => {
    if (error)
      errorRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
  }, [error]);
  const orders = activeOrders(state);
  const low = [...state.materials, ...state.parts, ...state.products].filter(
    (i) => i.stock <= i.minimum,
  );
  const matches =
    search.length > 1
      ? [
          ...state.materials.map((v) => ({ ...v, path: "materiais" })),
          ...state.parts.map((v) => ({ ...v, path: "pecas" })),
          ...state.products.map((v) => ({ ...v, path: "brinquedos" })),
          ...state.customers.map((v) => ({ ...v, path: "clientes" })),
          ...state.suppliers.map((v) => ({ ...v, path: "fornecedores" })),
          ...state.orders.map((v) => ({
            id: v.id,
            name: "Pedido #" + v.number,
            path: "pedidos/" + v.id,
          })),
        ]
          .filter((v) => v.name.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 8)
      : [];
  return (
    <div className={"app-shell" + (collapsed ? " collapsed" : "")}>
      <aside className={"sidebar " + (open ? "open" : "")}>
        <button
          type="button"
          className="collapse-toggle"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!collapsed}
        >
          <ChevronLeft size={15} />
        </button>
        <Link href="/painel">
          <Brand small logo={state.settings.logo} />
        </Link>
        <button
          className="icon-btn close-menu"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        >
          <X />
        </button>
        <div className="workspace">
          <span className="workspace-dot" />
          <div>
            <b>Meu ateliê</b>
            <small>Gestão da sua loja</small>
          </div>
          <ChevronRight size={16} />
        </div>
        <nav>
          {links.map((l, i) => (
            <div key={l.path}>
              {[1, 10, 14, 17].includes(i) ? (
                <p className="nav-group">
                  {i === 1
                    ? "MATERIAIS E PRODUÇÃO"
                    : i === 10
                      ? "RELACIONAMENTO"
                      : i === 14
                        ? "FINANCEIRO"
                        : "SUA LOJA"}
                </p>
              ) : null}
              <Link
                onClick={() => setOpen(false)}
                title={collapsed ? l.name : undefined}
                href={"/painel" + (l.path ? "/" + l.path : "")}
                className={
                  path === "/painel" + (l.path ? "/" + l.path : "") ||
                  (l.path === "pedidos" && path.startsWith("/painel/pedidos/"))
                    ? "selected"
                    : ""
                }
              >
                <l.icon size={18} />
                <span className="nav-label">{l.name}</span>
                {l.path === "pedidos" && orders.length ? (
                  <span className="nav-count">{orders.length}</span>
                ) : null}
              </Link>
            </div>
          ))}
        </nav>
        <AccountMenu
          demo={demo}
          leaving={leaving}
          onLogout={logout}
          onHelp={() => setHelp(true)}
        />
      </aside>
      {open ? (
        <button
          className="overlay"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        />
      ) : null}
      <div className="main-column">
        <header className="topbar">
          <button
            className="icon-btn mobile-only"
            aria-label="Abrir menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <div className="global-search">
            <Search size={18} />
            <input
              aria-label="Busca global"
              placeholder="Buscar no seu ateliê…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search.length > 1 ? (
              <div className="search-results">
                {matches.length ? (
                  matches.map((m) => (
                    <Link
                      key={m.id}
                      onClick={() => setSearch("")}
                      href={
                        "/painel/" +
                        m.path +
                        "?busca=" +
                        encodeURIComponent(m.name)
                      }
                    >
                      {m.name}
                      <ChevronRight size={16} />
                    </Link>
                  ))
                ) : (
                  <p>Nenhum resultado.</p>
                )}
              </div>
            ) : null}
          </div>
          <div className="top-actions">
            <Link className="store-link" href="/loja" target="_blank">
              <Store size={16} />
              Ver minha loja
            </Link>
            <button
              className="icon-btn help-btn"
              aria-label="Como usar"
              title="Como usar"
              onClick={() => setHelp(true)}
            >
              <CircleHelp size={20} />
            </button>
            <button
              className="icon-btn notification"
              aria-label="Notificações"
              onClick={() => setNotices(!notices)}
            >
              <Bell size={20} />
              {low.length ? <i /> : null}
            </button>
            <button
              className="icon-btn"
              aria-label="Sair"
              disabled={leaving}
              onClick={logout}
            >
              <LogOut size={19} />
            </button>
            <span className="avatar">BB</span>
          </div>
          {notices ? (
            <div className="notification-panel">
              <h3>Atenção necessária</h3>
              {low.map((v) => (
                <p key={v.id}>
                  <b>{v.name}</b>
                  <small>
                    Estoque baixo: {v.stock} {v.unit}
                  </small>
                </p>
              ))}
              {orders.map((o) => (
                <Link key={o.id} href={"/painel/pedidos/" + o.id}>
                  Pedido #{o.number} • {o.status}
                </Link>
              ))}
              {!low.length && !orders.length ? <p>Tudo em dia.</p> : null}
            </div>
          ) : null}
        </header>
        {demo ? (
          <div className="demo-banner">
            <span>
              Modo demonstração • dados fictícios salvos neste navegador.
            </span>
            <Link href="/painel/configuracoes">
              Configurar meu sistema <ChevronRight size={13} />
            </Link>
          </div>
        ) : null}
        <main className="main-content">
          {screenSteps && !loading ? (
            <ScreenHint
              screen={screen}
              blocked={Boolean(tour)}
              onOpen={() => startTour(screenSteps)}
            />
          ) : null}
          {error ? (
            <div className="error" role="alert" ref={errorRef}>
              {error === "FORBIDDEN" ? (
                "Este usuário não tem acesso ao painel. Configure o administrador no Supabase."
              ) : error === "UNAUTHENTICATED" ? (
                <Link href="/login">Entre novamente para continuar.</Link>
              ) : (
                error
              )}
            </div>
          ) : null}
          {loading ? (
            <div className="loading">Preparando seu ateliê…</div>
          ) : (
            children
          )}
        </main>
        <button
          className="fab"
          aria-label="Ações rápidas"
          onClick={() => setActions(!actions)}
        >
          <Plus />
        </button>
        {actions ? (
          <div className="quick-actions">
            {[
              ["Nova compra", "compras"],
              ["Novo pedido", "pedidos"],
              ["Nova produção", "producao"],
              ["Registrar perda", "perdas"],
              ["Novo material", "materiais"],
              ["Novo cliente", "clientes"],
            ].map(([label, url]) => (
              <Link
                key={url}
                onClick={() => setActions(false)}
                href={"/painel/" + url + "?novo=1&acao=" + Date.now()}
              >
                {label}
                <Plus size={16} />
              </Link>
            ))}
          </div>
        ) : null}
        {help ? (
          <HelpCenter
            onClose={() => setHelp(false)}
            onTour={() => startTour(mainTour, true)}
            onScreen={() => screenSteps && startTour(screenSteps)}
            hasScreen={Boolean(screenSteps)}
          />
        ) : null}
        {tour ? (
          <Tour
            key={tour.steps === mainTour ? "main" : screen}
            steps={tour.steps}
            onClose={closeTour}
            onMenu={tourMenu}
          />
        ) : null}
        {message ? (
          <div className="toast" role="status">
            {message}
          </div>
        ) : null}
        <nav className="mobile-bottom">
          {[links[0], links[10], links[8], links[9]].map((l) => (
            <Link key={l.path} href={"/painel" + (l.path ? "/" + l.path : "")}>
              <l.icon size={21} />
              <small>{l.name}</small>
            </Link>
          ))}
          <button onClick={() => setOpen(true)}>
            <Menu size={21} />
            <small>Menu</small>
          </button>
        </nav>
      </div>
    </div>
  );
}
