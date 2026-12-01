"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { BriefForm } from "@/components/BriefForm";
import type { Brief, PosterDoc } from "@/lib/types";
import type { PisteResult } from "@/lib/client/pipeline";

// Polotno ne fonctionne que dans le navigateur.
const Editor = dynamic(() => import("@/components/Editor"), { ssr: false });

type Etape = { nom: "brief" } | { nom: "generation"; log: string[] } | { nom: "choix"; resultats: PisteResult[] } | { nom: "edition"; doc: PosterDoc };

export default function Home() {
  const [etape, setEtape] = useState<Etape>({ nom: "brief" });

  async function lancer(brief: Brief) {
    const log: string[] = [];
    setEtape({ nom: "generation", log });
    const { generate } = await import("@/lib/client/pipeline");
    try {
      const resultats = await generate(brief, (msg) => {
        log.push(msg);
        setEtape({ nom: "generation", log: [...log] });
      });
      setEtape({ nom: "choix", resultats });
    } catch (e) {
      log.push(`Erreur : ${(e as Error).message}`);
      setEtape({ nom: "generation", log: [...log] });
    }
  }

  if (etape.nom === "brief") return <main><BriefForm onSubmit={lancer} /></main>;

  if (etape.nom === "generation")
    return (
      <main>
        <h1>Préparation de vos pistes…</h1>
        <ul className="log">{etape.log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </main>
    );

  if (etape.nom === "choix")
    return (
      <main>
        <h1>Trois pistes pour vous</h1>
        <div className="pistes">
          {etape.resultats.map((r, i) => (
            <article key={i}>
              <img src={r.png} alt={r.piste.titre} />
              <h2>{r.piste.titre}</h2>
              <p>{r.piste.intention}</p>
              {r.report && (
                <p className="juge">
                  Avis du juge : {r.ok ? "publiable" : "à retravailler"} · {r.report.pointsForts.slice(0, 2).join(" · ")}
                </p>
              )}
              <button onClick={() => setEtape({ nom: "edition", doc: r.doc })}>Choisir cette piste</button>
            </article>
          ))}
        </div>
      </main>
    );

  return <Editor initial={etape.doc} />;
}
