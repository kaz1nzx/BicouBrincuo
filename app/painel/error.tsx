"use client";
import { useEffect } from "react";
import Link from "next/link";
/** Erro dentro de uma tela do painel: o menu e a barra superior continuam
 * disponíveis para a pessoa ir para outra tela. */
export default function PanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="panel">
      <h1>Não foi possível carregar esta tela.</h1>
      <p className="muted">
        Tente novamente. Seus dados já salvos são preservados.
      </p>
      <div className="form-footer">
        <Link className="btn" href="/painel">
          Ir para a visão geral
        </Link>
        <button className="btn primary" onClick={reset}>
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
