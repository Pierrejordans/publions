"use client";
import { createStore } from "polotno/model/store";
import { assembleDoc } from "../assemble";
import type { Brief, JudgeReport, Piste, PosterDoc } from "../types";

export type PisteResult = { piste: Piste; doc: PosterDoc; png: string; report: JudgeReport | null; ok: boolean; tours: number };

const MAX_TOURS_AUTO = 2;

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try {
      msg = JSON.parse(text).error ?? text;
    } catch {}
    throw new Error(msg || `${url} : erreur ${res.status}`);
  }
  return res.json();
}

/** Store Polotno hors écran, utilisé uniquement pour rendre des PNG à montrer au juge. */
let renderStore: ReturnType<typeof createStore> | null = null;
export async function renderPng(doc: PosterDoc): Promise<string> {
  renderStore ??= createStore({ key: process.env.NEXT_PUBLIC_POLOTNO_KEY ?? "", showCredit: true });
  renderStore.loadJSON(doc);
  await renderStore.waitLoading();
  // ~1000 px de large suffisent au juge et limitent les tokens image.
  return renderStore.toDataURL({ pixelRatio: Math.min(1, 1000 / doc.width), mimeType: "image/png" });
}

/** Une piste : visuel FLUX -> assemblage -> rendu -> juge -> corrections automatiques (2 tours max). */
async function runPiste(brief: Brief, piste: Piste, onStep: (msg: string) => void): Promise<PisteResult> {
  const visuelEl = piste.document.pages[0].children.find((c) => c.src === "{{VISUEL}}");
  let visuel: string | null = null;
  if (visuelEl) {
    onStep(`« ${piste.titre} » : génération du visuel`);
    const r = await post<{ src: string }>("/api/visuel", {
      prompt: piste.promptImage,
      width: visuelEl.width ?? piste.document.width,
      height: visuelEl.height ?? piste.document.height,
    });
    visuel = r.src;
  }
  let doc = assembleDoc(piste.document, visuel, piste.calquesSvg);
  let png = await renderPng(doc);
  let report: JudgeReport | null = null;
  let ok = false;
  let tours = 0;
  for (; tours <= MAX_TOURS_AUTO; tours++) {
    onStep(`« ${piste.titre} » : relecture par le juge (tour ${tours + 1})`);
    const j = await post<{ report: JudgeReport; ok: boolean }>("/api/juge", { png, brief, doc, intention: piste.intention });
    report = j.report;
    ok = j.ok;
    if (ok || tours === MAX_TOURS_AUTO || report.corrections.length === 0) break;
    onStep(`« ${piste.titre} » : application de ${report.corrections.length} correction(s)`);
    const r = await post<{ document: PosterDoc }>("/api/retouche", {
      doc,
      demandes: report.corrections.map((c) => `[${c.calqueId}] ${c.probleme} -> ${c.action}`),
    });
    doc = r.document;
    png = await renderPng(doc);
  }
  return { piste, doc, png, report, ok, tours };
}

/** Brief -> 3 pistes jugées. Les pistes sont rendues l'une après l'autre (un seul store de rendu). */
export async function generate(brief: Brief, onStep: (msg: string) => void): Promise<PisteResult[]> {
  onStep("Le directeur artistique imagine 3 pistes");
  const { pistes } = await post<{ pistes: Piste[] }>("/api/pistes", brief);
  const results: PisteResult[] = [];
  for (const p of pistes) {
    try {
      results.push(await runPiste(brief, p, onStep));
    } catch (e) {
      onStep(`« ${p.titre} » abandonnée : ${(e as Error).message}`);
    }
  }
  return results;
}

export async function retouche(doc: PosterDoc, demande: string): Promise<{ document: PosterDoc; resume: string }> {
  return post("/api/retouche", { doc, demandes: [demande] });
}
