import { ZodError } from "zod";
import { describeIssues } from "./schemas";
/** Lê a resposta JSON das rotas da API. Uma página de erro em HTML (proxy,
 * hospedagem fora do ar) não vira "Unexpected token <" na tela. */
export async function readJson<T = Record<string, unknown>>(
  response: Response,
): Promise<T & { error?: string }> {
  let data: (T & { error?: string }) | null = null;
  try {
    data = await response.json();
  } catch {
    /* tratado abaixo */
  }
  if (!response.ok)
    throw new Error(
      data?.error ||
        "O servidor não respondeu corretamente (código " +
          response.status +
          "). Tente novamente em instantes.",
    );
  if (!data) throw new Error("Resposta inválida do servidor. Tente novamente.");
  return data;
}
/** Converte qualquer erro em uma frase em português para a pessoa. */
export function friendlyError(error: unknown, fallback: string) {
  if (error instanceof ZodError) return describeIssues(error.issues);
  if (
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" || error.code === 22)
  )
    return "O espaço da demonstração neste navegador acabou. Use fotos menores ou uma URL de imagem.";
  if (error instanceof TypeError && /fetch|network/i.test(error.message))
    return "Sem conexão com o servidor. Verifique sua internet e tente novamente.";
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
