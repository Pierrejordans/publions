import { NextResponse } from "next/server";
import { requireEnv, withErrors } from "@/lib/apiError";
import { z } from "zod";
import { isGoodEnough, judgePoster } from "@/lib/judge";
import { BriefSchema, PosterDocSchema } from "@/lib/types";

export const maxDuration = 120;

const Body = z.object({ png: z.string(), brief: BriefSchema, doc: PosterDocSchema, intention: z.string() });

export const POST = withErrors(async (req: Request) => {
  requireEnv("ANTHROPIC_API_KEY");
  const body = Body.parse(await req.json());
  const pngBase64 = body.png.replace(/^data:image\/png;base64,/, "");
  const report = await judgePoster({ pngBase64, brief: body.brief, doc: body.doc, intention: body.intention });
  return NextResponse.json({ report, ok: isGoodEnough(report) });
});
