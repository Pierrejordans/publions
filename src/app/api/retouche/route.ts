import { NextResponse } from "next/server";
import { requireEnv, withErrors } from "@/lib/apiError";
import { z } from "zod";
import { llmJson } from "@/lib/llm";
import { RETOUCHE_SYSTEM } from "@/lib/prompts";
import { PisteSchema, PosterDocSchema } from "@/lib/types";

export const maxDuration = 120;

const Body = z.object({ doc: PosterDocSchema, demandes: z.array(z.string()).min(1) });
const Out = z.object({ document: PosterDocSchema, calquesSvg: PisteSchema.shape.calquesSvg, resume: z.string() });

/**
 * Applique des retouches (bénévole ou juge) au document.
 * Les sources lourdes (images, SVG en data URL) sont remplacées par des marqueurs avant l'envoi au LLM,
 * puis restaurées : le LLM ne manipule que la mise en page.
 */
export const POST = withErrors(async (req: Request) => {
  requireEnv("LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL");
  const { doc, demandes } = Body.parse(await req.json());
  const sources = new Map<string, string>();
  const light = {
    ...doc,
    pages: doc.pages.map((p) => ({
      ...p,
      children: p.children.map((el) => {
        if (el.src && el.src.length > 200) {
          sources.set(el.id, el.src);
          return { ...el, src: `{{SRC:${el.id}}}` };
        }
        return el;
      }),
    })),
  };
  const out = await llmJson({
    system: RETOUCHE_SYSTEM,
    user: `Document :\n${JSON.stringify(light)}\n\nDemandes :\n- ${demandes.join("\n- ")}`,
    schema: Out,
    temperature: 0.4,
  });
  const newSvg = new Map(out.calquesSvg.map((c) => [c.id, c.svg]));
  const restored = {
    ...out.document,
    pages: out.document.pages.map((p) => ({
      ...p,
      children: p.children.map((el) => {
        const m = el.src?.match(/^\{\{SRC:(.+)\}\}$/);
        if (m && sources.has(m[1])) return { ...el, src: sources.get(m[1]) };
        const s = el.src?.match(/^\{\{SVG:(.+)\}\}$/);
        if (s && newSvg.has(s[1])) {
          return { ...el, src: `data:image/svg+xml;base64,${Buffer.from(newSvg.get(s[1])!).toString("base64")}` };
        }
        return el;
      }),
    })),
  };
  return NextResponse.json({ document: restored, resume: out.resume });
});
