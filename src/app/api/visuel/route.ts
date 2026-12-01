import { NextResponse } from "next/server";
import { z } from "zod";
import { generateImage } from "@/lib/flux";

export const maxDuration = 150;

const Body = z.object({ prompt: z.string().min(1), width: z.number(), height: z.number() });

export async function POST(req: Request) {
  const body = Body.parse(await req.json());
  const src = await generateImage(body);
  return NextResponse.json({ src });
}
