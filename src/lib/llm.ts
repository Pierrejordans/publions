import type { z } from "zod";

/**
 * Appel au directeur artistique via une API compatible OpenAI (GLM 5.3 Flash par défaut).
 * Renvoie un objet validé par le schéma ; une seconde tentative est faite en renvoyant l'erreur au modèle.
 */
export async function llmJson<T>(opts: {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  temperature?: number;
}): Promise<T> {
  const base = process.env.LLM_BASE_URL;
  const key = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!base || !key || !model) throw new Error("LLM_BASE_URL, LLM_API_KEY et LLM_MODEL doivent être définis");

  const messages: { role: string; content: string }[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts.temperature ?? 0.9,
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const content: string = data.choices?.[0]?.message?.content ?? "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = undefined;
    }
    const result = opts.schema.safeParse(parsed);
    if (result.success) return result.data;
    messages.push({ role: "assistant", content });
    messages.push({
      role: "user",
      content: `Ta réponse n'est pas conforme au schéma attendu. Erreurs : ${result.success ? "" : JSON.stringify(result.error.issues).slice(0, 2000)}. Renvoie uniquement le JSON corrigé.`,
    });
  }
  throw new Error("Le LLM n'a pas produit de JSON valide après 2 tentatives");
}
