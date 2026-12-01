"use client";
import { track as vercelTrack } from "@vercel/analytics";

/**
 * Funil medido (nomes alinhados aos eventos recomendados do GA4):
 * simulator_start -> simulation_complete -> lead_form_view -> generate_lead -> whatsapp_click
 * Engajamento: assumptions_change, calculation_view, share, print
 */
export type EventName =
  | "simulator_start"
  | "simulation_complete"
  | "assumptions_change"
  | "calculation_view"
  | "share"
  | "print"
  | "lead_form_view"
  | "generate_lead"
  | "lead_error"
  | "whatsapp_click";

type Props = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(name: EventName, props: Props = {}) {
  const clean = Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) as Record<
    string,
    string | number | boolean
  >;
  try {
    window.gtag?.("event", name, clean);
  } catch {}
  try {
    vercelTrack(name, clean);
  } catch {}
  if (process.env.NODE_ENV !== "production") console.debug("[track]", name, clean);
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;

/** Guarda a origem da primeira visita para o lead chegar com o canal certo. */
export function getUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const url = new URLSearchParams(window.location.search);
  let saved: Record<string, string> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem("utm") || "{}");
  } catch {}
  for (const k of UTM_KEYS) {
    const v = url.get(k);
    if (v) saved[k] = v.slice(0, 100);
  }
  if (!saved.referrer && document.referrer) saved.referrer = document.referrer.slice(0, 200);
  try {
    sessionStorage.setItem("utm", JSON.stringify(saved));
  } catch {}
  return saved;
}

export function faixaFaturamento(v: number) {
  if (v <= 6750) return "ate_6.7k";
  if (v <= 20000) return "6.7k_20k";
  if (v <= 50000) return "20k_50k";
  if (v <= 100000) return "50k_100k";
  return "100k_mais";
}
