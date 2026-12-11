import { NextResponse } from "next/server";
import { checkout } from "@/lib/engine";
import { checkoutSchema } from "@/lib/schemas";
import { transact } from "@/lib/repository";
import { serviceClient } from "@/lib/supabase/server";
import { body, sameOrigin, apiError } from "@/lib/http";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = await body(request);
    // Valida antes de consumir o limite por hora: formulários com erro de
    // digitação (ou robôs que preenchem o honeypot) não gastam a cota.
    checkoutSchema.parse(input);
    const { data, error } = await serviceClient().rpc("allow_checkout", {
      p_shop_id: process.env.SHOP_ID!,
      p_limit: Number(process.env.CHECKOUT_HOURLY_LIMIT || 100),
    });
    if (error)
      throw new Error("Banco indisponível. Tente novamente em instantes.");
    if (!data)
      return NextResponse.json(
        { error: "Limite temporário de pedidos. Tente novamente mais tarde." },
        { status: 429, headers: { "Cache-Control": "no-store" } },
      );
    const { result } = await transact((s) => {
      const r = checkout(s, input);
      return {
        state: r.state,
        result: { number: r.order.number, total: r.order.total },
      };
    }, "loja");
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return apiError(e);
  }
}
