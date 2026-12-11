import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { describeIssues } from "./schemas";
export function sameOrigin(request: Request) {
  const expected = process.env.APP_ORIGIN;
  if (!expected || request.headers.get("origin") !== new URL(expected).origin)
    throw new Error("Origem não autorizada.");
}
export async function body(request: Request) {
  const text = await request.text();
  if (text.length > 8_000_000) throw new Error("Requisição muito grande.");
  return JSON.parse(text);
}
export function apiError(error: unknown) {
  let message =
    error instanceof ZodError
      ? describeIssues(error.issues)
      : error instanceof SyntaxError
        ? "Requisição inválida."
        : error instanceof Error
          ? error.message
          : "Erro inesperado.";
  // Falha de configuração do servidor: detalhes ficam no log, não na
  // resposta (as rotas públicas também usam esta função).
  const misconfigured = message.startsWith("Configuração incompleta");
  if (misconfigured) {
    console.error(message);
    message = "Serviço temporariamente indisponível. Tente novamente mais tarde.";
  }
  const status =
    message === "UNAUTHENTICATED"
      ? 401
      : message === "FORBIDDEN"
        ? 403
        : misconfigured || message.includes("Banco indisponível")
          ? 503
          : 400;
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
