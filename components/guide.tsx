"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Compass, Lightbulb, MessageCircle, X } from "lucide-react";
import { Modal } from "./ui";
import { faq, formTips, type TourStep } from "./guide-content";
import { SUPPORT_WHATSAPP, supportLink } from "./account";

/* O que já foi visto fica só neste navegador, separado dos dados da loja. */
const KEY = "bicou-brincou-guia-v1";
type Seen = {
  tour?: boolean;
  screens?: Record<string, boolean>;
  forms?: Record<string, boolean>;
};
export function readSeen(): Seen {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? (v as Seen) : {};
  } catch {
    return {};
  }
}
export function markSeen(kind: "tour"): void;
export function markSeen(kind: "screens" | "forms", id: string): void;
export function markSeen(kind: keyof Seen, id?: string) {
  try {
    const seen = readSeen();
    if (kind === "tour") seen.tour = true;
    else seen[kind] = { ...(seen[kind] || {}), [id!]: true };
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    /* Sem armazenamento: o guia pode aparecer de novo, sem prejuízo. */
  }
}

const mobile = () => window.innerWidth <= 700;
function visible(el: Element | null): el is HTMLElement {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return (
    r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
  );
}
type Box = { top: number; left: number; width: number; height: number };

/** Passeio guiado: escurece a tela, destaca uma parte e explica o que ela faz. */
export function Tour({
  steps,
  onClose,
  onMenu,
}: {
  steps: TourStep[];
  onClose: () => void;
  onMenu?: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(0),
    [box, setBox] = useState<Box | null>(null),
    [ready, setReady] = useState(false),
    [card, setCard] = useState<{ top: number; left: number } | null>(null);
  const direction = useRef(1),
    cardRef = useRef<HTMLDivElement>(null),
    target = useRef<HTMLElement | null>(null);
  const step = steps[index];

  const measure = useCallback(() => {
    const el = target.current;
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({
      top: r.top - 6,
      left: r.left - 6,
      width: r.width + 12,
      height: r.height + 12,
    });
  }, []);

  // Encontra o elemento do passo; se ele não existe nesta tela, pula o passo.
  useEffect(() => {
    if (!step) return;
    setReady(false);
    const needsMenu = Boolean(step.menu) && mobile();
    onMenu?.(needsMenu);
    const timer = window.setTimeout(
      () => {
        if (!step.target) {
          target.current = null;
          setBox(null);
          setReady(true);
          return;
        }
        const el = [...document.querySelectorAll(step.target)].find(visible);
        if (!el) {
          const next = index + direction.current;
          if (next < 0) {
            direction.current = 1;
            setIndex(index + 1);
          } else if (next >= steps.length) onClose();
          else setIndex(next);
          return;
        }
        el.scrollIntoView({ block: "center", inline: "nearest" });
        target.current = el;
        measure();
        setReady(true);
      },
      needsMenu ? 260 : 30,
    );
    return () => window.clearTimeout(timer);
  }, [index, step, steps.length, onClose, onMenu, measure]);

  useEffect(() => {
    const update = () => measure();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [measure]);

  // Põe o cartão ao lado do destaque, sem sair da tela.
  useLayoutEffect(() => {
    const c = cardRef.current;
    if (!c || !ready) return;
    const w = c.offsetWidth,
      h = c.offsetHeight,
      vw = window.innerWidth,
      vh = window.innerHeight,
      gap = 14,
      clamp = (v: number, max: number) => Math.max(12, Math.min(v, max - 12));
    if (!box) {
      setCard({ top: (vh - h) / 2, left: (vw - w) / 2 });
      return;
    }
    if (box.left + box.width + gap + w < vw - 12)
      setCard({
        left: box.left + box.width + gap,
        top: clamp(box.top, vh - h),
      });
    else if (box.top + box.height + gap + h < vh - 12)
      setCard({
        top: box.top + box.height + gap,
        left: clamp(box.left, vw - w),
      });
    else if (box.top - gap - h > 12)
      setCard({ top: box.top - gap - h, left: clamp(box.left, vw - w) });
    else setCard({ top: vh - h - 12, left: (vw - w) / 2 });
  }, [box, ready, index]);

  const go = useCallback(
    (d: number) => {
      direction.current = d;
      const next = index + d;
      if (next >= steps.length) onClose();
      else if (next >= 0) setIndex(next);
    },
    [index, steps.length, onClose],
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [go, onClose]);

  if (!step) return null;
  const last = index === steps.length - 1;
  return (
    <div
      className="tour"
      role="dialog"
      aria-modal="true"
      aria-label="Passeio guiado"
    >
      <div className={"tour-blocker" + (box ? "" : " dim")} />
      {box && ready ? <div className="tour-spot" style={box} /> : null}
      <div
        ref={cardRef}
        className="tour-card"
        style={
          ready && card
            ? { top: card.top, left: card.left }
            : { visibility: "hidden", top: 0, left: 0 }
        }
      >
        <button
          className="icon-btn tour-close"
          onClick={onClose}
          aria-label="Fechar guia"
        >
          <X size={16} />
        </button>
        <small className="tour-count">
          {index + 1} de {steps.length}
        </small>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <footer>
          <button className="text-link" type="button" onClick={onClose}>
            {last ? "Fechar" : "Pular guia"}
          </button>
          <span>
            {index > 0 ? (
              <button
                className="btn small"
                type="button"
                onClick={() => go(-1)}
              >
                Voltar
              </button>
            ) : null}
            <button
              className="btn small primary"
              type="button"
              onClick={() => go(1)}
            >
              {last ? "Concluir" : "Próximo"}
            </button>
          </span>
        </footer>
      </div>
    </div>
  );
}

/** Central “Como usar”: passeio, guia da tela e dúvidas comuns. */
export function HelpCenter({
  onClose,
  onTour,
  onScreen,
  hasScreen,
}: {
  onClose: () => void;
  onTour: () => void;
  onScreen: () => void;
  hasScreen: boolean;
}) {
  return (
    <Modal title="Como usar o sistema" onClose={onClose}>
      <div className="help-actions">
        <button type="button" className="help-choice" onClick={onTour}>
          <Compass size={22} />
          <span>
            <b>Fazer o passeio guiado</b>
            <small>Conheça cada parte do painel, passo a passo.</small>
          </span>
        </button>
        <button
          type="button"
          className="help-choice"
          onClick={onScreen}
          disabled={!hasScreen}
        >
          <Lightbulb size={22} />
          <span>
            <b>Guia desta tela</b>
            <small>Para que serve, onde cadastrar e onde editar.</small>
          </span>
        </button>
      </div>
      <h3 className="help-heading">Por onde começar</h3>
      <ol className="help-steps">
        <li>
          Cadastre os <b>fornecedores</b> e as <b>matérias-primas</b>, com o
          estoque e o custo de hoje.
        </li>
        <li>
          Cadastre as <b>peças</b> de madeira (a madeira de origem precisa estar
          em cm).
        </li>
        <li>
          Cadastre os <b>brinquedos</b> e monte a <b>ficha técnica</b> de cada
          um.
        </li>
        <li>
          No dia a dia: registre <b>compras</b>, <b>cortes</b> (Transformação),{" "}
          <b>produções</b> e <b>pedidos</b>.
        </li>
        <li>
          Marque o pedido como <b>Enviado</b> para registrar a venda e tirar os
          brinquedos do estoque.
        </li>
      </ol>
      <h3 className="help-heading">Dúvidas comuns</h3>
      <div className="help-faq">
        {faq.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      {SUPPORT_WHATSAPP ? (
        <a
          className="btn full help-support"
          href={supportLink()}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} /> Ainda com dúvida? Falar com o suporte
        </a>
      ) : null}
    </Modal>
  );
}

/** Aviso discreto na primeira visita a uma tela. */
export function ScreenHint({
  screen,
  onOpen,
  blocked,
}: {
  screen: string;
  onOpen: () => void;
  blocked: boolean;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const seen = readSeen();
    setShow(!blocked && Boolean(seen.tour) && !seen.screens?.[screen]);
  }, [screen, blocked]);
  if (!show) return null;
  const dismiss = () => {
    markSeen("screens", screen);
    setShow(false);
  };
  return (
    <div className="screen-hint" role="status">
      <Lightbulb size={18} />
      <span>
        Primeira vez nesta tela? Veja em poucos passos como ela funciona.
      </span>
      <button
        className="btn small primary"
        type="button"
        onClick={() => {
          dismiss();
          onOpen();
        }}
      >
        Ver como funciona
      </button>
      <button className="text-link" type="button" onClick={dismiss}>
        Agora não
      </button>
    </div>
  );
}

/** Dicas dentro do formulário: abertas na primeira vez, depois recolhidas. */
export function FormHelp({ topic }: { topic: string }) {
  const tip = formTips[topic];
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!readSeen().forms?.[topic]) {
      setOpen(true);
      markSeen("forms", topic);
    }
  }, [topic]);
  if (!tip) return null;
  return (
    <details
      className="form-help"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Lightbulb size={16} />{" "}
        {open ? tip.title : "Ver dicas de preenchimento"}
      </summary>
      <ul>
        {tip.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p>{tip.after}</p>
    </details>
  );
}
