import { NextResponse } from "next/server";
import { requireEnv, withErrors } from "@/lib/apiError";
import { z } from "zod";
import { generateImage } from "@/lib/flux";

export const maxDuration = 150;

const Body = z.object({ prompt: z.string().min(1), width: z.number(), height: z.number() });

export const POST = withErrors(async (req: Request) => {
  requireEnv("BFL_API_KEY");
  const body = Body.parse(await req.json());
  const src = await generateImage(body);
  return NextResponse.json({ src });
});
