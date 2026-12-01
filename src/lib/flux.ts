/**
 * Génération d'image via l'API Black Forest Labs (https://docs.bfl.ai).
 * Flux asynchrone : POST -> polling_url -> result.sample (URL signée valable 10 min).
 * On renvoie une data URL pour ne pas dépendre de l'expiration.
 */
export async function generateImage(opts: { prompt: string; width: number; height: number }): Promise<string> {
  const key = process.env.BFL_API_KEY;
  const model = process.env.BFL_MODEL ?? "flux-2-pro";
  if (!key) throw new Error("BFL_API_KEY manquante");

  // Dimensions multiples de 16, plafonnées pour garder un coût d'environ 1 à 2 mégapixels.
  const scale = Math.min(1, Math.sqrt((1440 * 2048) / (opts.width * opts.height)));
  const round16 = (n: number) => Math.max(256, Math.round((n * scale) / 16) * 16);

  const base = process.env.BFL_BASE_URL ?? "https://api.eu.bfl.ai";
  const submit = await fetch(`${base}/v1/${model}`, {
    method: "POST",
    headers: { accept: "application/json", "Content-Type": "application/json", "x-key": key },
    body: JSON.stringify({ prompt: opts.prompt, width: round16(opts.width), height: round16(opts.height), output_format: "png" }),
  });
  if (!submit.ok) throw new Error(`BFL ${submit.status}: ${await submit.text()}`);
  const { polling_url } = (await submit.json()) as { id: string; polling_url: string };

  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1000));
    const poll = await fetch(polling_url, { headers: { accept: "application/json", "x-key": key } });
    const body = (await poll.json()) as { status: string; result?: { sample: string } };
    if (body.status === "Ready" && body.result) {
      const img = await fetch(body.result.sample);
      const buf = Buffer.from(await img.arrayBuffer());
      return `data:image/png;base64,${buf.toString("base64")}`;
    }
    if (body.status === "Error" || body.status === "Failed" || body.status.includes("Moderated")) {
      throw new Error(`BFL : génération refusée ou en échec (${body.status})`);
    }
  }
  throw new Error("BFL : délai dépassé");
}
