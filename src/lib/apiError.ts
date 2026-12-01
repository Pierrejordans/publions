import { NextResponse } from "next/server";

/** Enveloppe une route : renvoie un message lisible au lieu d'un 500 opaque. */
export function withErrors(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await handler(req);
    } catch (e) {
      const message = (e as Error).message ?? String(e);
      console.error(message);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}

/** Vérifie la présence des variables d'environnement nécessaires. */
export function requireEnv(...names: string[]) {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    throw new Error(`Clé(s) manquante(s) dans .env.local : ${missing.join(", ")}. Renseigne-les puis relance le serveur.`);
  }
}
