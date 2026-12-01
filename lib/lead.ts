import type { Atividade } from "./calc";
import { ATIVIDADES } from "./calc";

export type LeadPayload = {
  nome: string;
  whatsapp: string;
  email?: string;
  consentimento: boolean;
  simulacao: { faturamentoMensal: number; atividade: Atividade; socios: number };
  origem?: Record<string, string>;
  website?: string; // honeypot: humano não preenche
};

export function validarLead(raw: unknown): { ok: true; lead: LeadPayload } | { ok: false; erro: string } {
  if (!raw || typeof raw !== "object") return { ok: false, erro: "Dados inválidos." };
  const d = raw as Record<string, unknown>;
  const nome = String(d.nome ?? "").trim().slice(0, 80);
  const whatsapp = String(d.whatsapp ?? "").replace(/\D/g, "");
  const email = String(d.email ?? "").trim().slice(0, 120);
  const s = (d.simulacao ?? {}) as Record<string, unknown>;

  if (nome.length < 2) return { ok: false, erro: "Informe seu nome." };
  if (whatsapp.length < 10 || whatsapp.length > 13) return { ok: false, erro: "WhatsApp inválido. Use DDD + número." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: "E-mail inválido." };
  if (d.consentimento !== true) return { ok: false, erro: "É preciso autorizar o contato." };
  const atividade = String(s.atividade) as Atividade;
  if (!(atividade in ATIVIDADES)) return { ok: false, erro: "Simulação inválida." };

  const origem: Record<string, string> = {};
  if (d.origem && typeof d.origem === "object") {
    for (const [k, v] of Object.entries(d.origem as Record<string, unknown>).slice(0, 6)) {
      origem[k.slice(0, 20)] = String(v).slice(0, 200);
    }
  }

  return {
    ok: true,
    lead: {
      nome,
      whatsapp,
      email: email || undefined,
      consentimento: true,
      simulacao: {
        faturamentoMensal: Math.max(0, Number(s.faturamentoMensal) || 0),
        atividade,
        socios: Math.min(10, Math.max(1, Math.round(Number(s.socios) || 1))),
      },
      origem,
      website: String(d.website ?? ""),
    },
  };
}
