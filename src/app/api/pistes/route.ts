import { NextResponse } from "next/server";
import { llmJson } from "@/lib/llm";
import { DA_SYSTEM } from "@/lib/prompts";
import { BriefSchema, FORMATS, PistesSchema } from "@/lib/types";

export const maxDuration = 120;

/** Brief -> 3 pistes créatives divergentes (concept + calques + JSON Polotno). */
export async function POST(req: Request) {
  const brief = BriefSchema.parse(await req.json());
  const f = FORMATS[brief.format];
  const out = await llmJson({
    system: DA_SYSTEM,
    user: `Format : ${f.label}, ${f.width} x ${f.height} px (document.width/height doivent valoir exactement ça).\n\nBrief :\n${JSON.stringify(brief, null, 2)}`,
    schema: PistesSchema,
    temperature: 1,
  });
  return NextResponse.json(out);
}
