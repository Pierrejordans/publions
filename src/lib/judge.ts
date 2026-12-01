import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { JudgeReportSchema, type Brief, type JudgeReport, type PosterDoc } from "./types";
import { JUDGE_SYSTEM } from "./prompts";

const client = new Anthropic();

/**
 * Le juge regarde le RENDU (PNG), comme un graphiste, et cite les calques à corriger.
 * Modèle différent du générateur pour éviter l'auto-complaisance.
 */
export async function judgePoster(opts: { pngBase64: string; brief: Brief; doc: PosterDoc; intention: string }): Promise<JudgeReport> {
  // Le juge reçoit la liste des calques (id + type + texte) pour pouvoir les nommer, pas le JSON complet.
  const calques = opts.doc.pages[0].children.map((c) => ({ id: c.id, type: c.type, text: c.text?.slice(0, 120) }));

  const response = await client.messages.parse({
    model: process.env.JUDGE_MODEL ?? "claude-opus-5-5",
    max_tokens: 16000,
    system: JUDGE_SYSTEM,
    output_config: { effort: "medium", format: zodOutputFormat(JudgeReportSchema) },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/png", data: opts.pngBase64 } },
          {
            type: "text",
            text: `Brief du bénévole :\n${JSON.stringify(opts.brief, null, 2)}\n\nIntention créative de cette piste : ${opts.intention}\n\nCalques de l'affiche :\n${JSON.stringify(calques, null, 2)}\n\nÉvalue l'affiche rendue ci-dessus.`,
          },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error(`Juge : pas de rapport exploitable (stop_reason=${response.stop_reason})`);
  }
  return response.parsed_output;
}

/** Seuil simple : publiable si aucun critère sous 6 et moyenne >= 7. */
export function isGoodEnough(r: JudgeReport): boolean {
  const s = Object.values(r.scores);
  return r.verdict === "publiable" && Math.min(...s) >= 6 && s.reduce((a, b) => a + b, 0) / s.length >= 7;
}
