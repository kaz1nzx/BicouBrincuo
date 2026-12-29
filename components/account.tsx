"use client";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, KeyRound, LogOut, CircleHelp } from "lucide-react";
import { Modal } from "./ui";
import { browserClient } from "@/lib/supabase/client";

/** WhatsApp Business do suporte: DDI + DDD + número, só dígitos. */
export const SUPPORT_WHATSAPP = "5515996448521";
const SUPPORT_TEXT = "Olá! Preciso de ajuda com o sistema Bicou Brincou.";
export const supportLink = () =>
  "https://wa.me/" +
  SUPPORT_WHATSAPP +
  "?text=" +
  encodeURIComponent(SUPPORT_TEXT);

/** Cartão da conta no rodapé do menu lateral, com suporte, senha e saída. */
export function AccountMenu({
  demo,
  leaving,
  onLogout,
  onHelp,
}: {
  demo: boolean;
  leaving: boolean;
  onLogout: () => void;
  onHelp: () => void;
}) {
  const [open, setOpen] = useState(false),
    [password, setPassword] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="sidebar-bottom" ref={ref}>
      {open ? (
        <div className="account-menu" role="menu">
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              onHelp();
            }}
          >
            <CircleHelp size={18} />
            Como usar
          </button>
          {SUPPORT_WHATSAPP ? (
            <a
              role="menuitem"
              href={supportLink()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
            >
              <MessageCircle size={18} />
              Falar com o suporte
            </a>
          ) : null}
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              setPassword(true);
            }}
          >
            <KeyRound size={18} />
            Trocar senha
          </button>
          <button
            role="menuitem"
            type="button"
            disabled={leaving}
            onClick={onLogout}
          >
            <LogOut size={18} />
            Sair da conta
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className="account-card"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Minha conta"
        onClick={() => setOpen(!open)}
      >
        <span className="avatar">BB</span>
        <span className="account-text">
          <b>Seu espaço de criação</b>
          <small>{demo ? "Demonstração local" : "Conta administrativa"}</small>
        </span>
      </button>
      {password ? (
        <ChangePassword demo={demo} onClose={() => setPassword(false)} />
      ) : null}
    </div>
  );
}

function passwordError(code?: string, message?: string) {
  if (code === "same_password")
    return "A nova senha precisa ser diferente da atual.";
  if (code === "weak_password")
    return "Senha muito fraca. Use pelo menos 8 caracteres, misturando letras e números.";
  if (code === "reauthentication_needed")
    return "Por segurança, saia da conta, entre de novo e tente outra vez.";
  return message || "Não foi possível trocar a senha.";
}

function ChangePassword({
  demo,
  onClose,
}: {
  demo: boolean;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(""),
    [next, setNext] = useState(""),
    [confirm, setConfirm] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(false);
  if (demo)
    return (
      <Modal title="Trocar senha" onClose={onClose}>
        <p>
          Na demonstração não há senha. Esta opção funciona quando o sistema
          está ligado ao banco de dados.
        </p>
        <footer className="form-footer">
          <button className="btn primary" type="button" onClick={onClose}>
            Entendi
          </button>
        </footer>
      </Modal>
    );
  return (
    <Modal title="Trocar senha" onClose={onClose}>
      {done ? (
        <>
          <div className="calculation" role="status">
            Senha alterada. Use a nova senha no próximo acesso.
          </div>
          <footer className="form-footer">
            <button className="btn primary" type="button" onClick={onClose}>
              Fechar
            </button>
          </footer>
        </>
      ) : (
        <form
          className="password-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (next !== confirm) {
              setError("A confirmação não é igual à nova senha.");
              return;
            }
            setBusy(true);
            try {
              const client = browserClient();
              const { data } = await client.auth.getUser();
              const email = data.user?.email;
              if (!email) {
                setError(
                  "Sessão expirada. Entre novamente para trocar a senha.",
                );
                return;
              }
              const check = await client.auth.signInWithPassword({
                email,
                password: current,
              });
              if (check.error) {
                setError("Senha atual incorreta.");
                return;
              }
              const { error } = await client.auth.updateUser({
                password: next,
              });
              if (error) {
                setError(passwordError(error.code, error.message));
                return;
              }
              setDone(true);
            } catch {
              setError("Sem conexão. Tente de novo em instantes.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Senha atual
            <input
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label>
            Nova senha (mínimo 8 caracteres)
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </label>
          <label>
            Repita a nova senha
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          {error ? (
            <div className="error" role="alert">
              {error}
            </div>
          ) : null}
          <footer className="form-footer">
            <button className="btn" type="button" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary" type="submit" disabled={busy}>
              {busy ? "Salvando…" : "Trocar senha"}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
