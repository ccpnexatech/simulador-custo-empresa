import { NextResponse } from "next/server";
import { validarLead } from "@/lib/lead";

/**
 * Recebe o lead e repassa para um webhook (Google Sheets via Apps Script, Make, n8n, CRM).
 * Sem banco de dados de propósito: o escritório já tem onde guardar contato,
 * e um banco aqui seria mais um sistema para manter e proteger (LGPD).
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "JSON inválido." }, { status: 400 });
  }

  const v = validarLead(body);
  if (!v.ok) return NextResponse.json({ ok: false, erro: v.erro }, { status: 422 });

  // Honeypot preenchido: responde 200 para o bot não insistir, mas descarta.
  if (v.lead.website) return NextResponse.json({ ok: true });

  const { website: _hp, ...lead } = v.lead;
  const registro = { ...lead, recebidoEm: new Date().toISOString() };

  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    try {
      const r = await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(registro),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw new Error(`webhook ${r.status}`);
    } catch (err) {
      console.error("[lead] falha no webhook", err);
      return NextResponse.json({ ok: false, erro: "Não conseguimos registrar agora. Tente pelo WhatsApp." }, { status: 502 });
    }
  } else {
    // Modo demo: o lead fica nos logs da Vercel, sem telefone completo.
    console.log("[lead]", JSON.stringify({ ...registro, whatsapp: registro.whatsapp.slice(0, 4) + "****" }));
  }

  return NextResponse.json({ ok: true });
}
