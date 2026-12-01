"use client";
import { useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react-lite";
import { PolotnoContainer, SidePanelWrap, WorkspaceWrap } from "polotno";
import { Toolbar } from "polotno/toolbar/toolbar";
import { ZoomButtons } from "polotno/toolbar/zoom-buttons";
import { SidePanel } from "polotno/side-panel";
import { Workspace } from "polotno/canvas/workspace";
import { createStore } from "polotno/model/store";
import "@blueprintjs/core/lib/css/blueprint.css";
import type { PosterDoc } from "@/lib/types";
import { retouche } from "@/lib/client/pipeline";
import { dataUrlToSvg, listEditableTexts, setEditableText, svgToDataUrl } from "@/lib/svgText";

type Store = ReturnType<typeof createStore>;

/** Éditeur Polotno intégré + panneau IA (chat de retouche, textes des calques SVG). */
export default function Editor({ initial }: { initial: PosterDoc }) {
  const store = useMemo(() => createStore({ key: process.env.NEXT_PUBLIC_POLOTNO_KEY ?? "", showCredit: true }), []);
  useEffect(() => {
    store.loadJSON(initial);
  }, [store, initial]);

  return (
    <div className="editor">
      <PolotnoContainer style={{ flex: 1, height: "100vh" }}>
        <SidePanelWrap>
          <SidePanel store={store} />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} downloadButtonEnabled />
          <Workspace store={store} />
          <ZoomButtons store={store} />
        </WorkspaceWrap>
      </PolotnoContainer>
      <aside className="ai-panel">
        <SvgTextPanel store={store} />
        <ChatPanel store={store} />
      </aside>
    </div>
  );
}

/**
 * Textes d'un calque SVG sélectionné : chaque frappe réécrit le SVG localement (aucun appel IA),
 * le rendu se met à jour en direct. Étape suivante : saisie directement sur le canevas au double-clic.
 */
const SvgTextPanel = observer(({ store }: { store: Store }) => {
  const el = store.selectedElements[0];
  if (!el || el.type !== "svg") return null;
  const svg = dataUrlToSvg(el.src);
  if (!svg) return null;
  const texts = listEditableTexts(svg);
  if (texts.length === 0) return null;
  return (
    <section>
      <h3>Textes du calque</h3>
      {texts.map((t) => (
        <input
          key={t.id}
          value={t.text}
          onChange={(e) => {
            const current = dataUrlToSvg(el.src);
            if (current) el.set({ src: svgToDataUrl(setEditableText(current, t.id, e.target.value)) });
          }}
        />
      ))}
    </section>
  );
});

function ChatPanel({ store }: { store: Store }) {
  const [log, setLog] = useState<{ role: "moi" | "ia"; text: string }[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const demande = input.trim();
    setInput("");
    setLog((l) => [...l, { role: "moi", text: demande }]);
    setBusy(true);
    try {
      const r = await retouche(store.toJSON() as unknown as PosterDoc, demande);
      store.history.transaction(() => store.loadJSON(r.document, true));
      setLog((l) => [...l, { role: "ia", text: r.resume }]);
    } catch (e) {
      setLog((l) => [...l, { role: "ia", text: `Erreur : ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="chat">
      <h3>Demander une retouche</h3>
      <div className="log">
        {log.map((m, i) => (
          <p key={i} className={m.role}>
            {m.text}
          </p>
        ))}
      </div>
      <textarea
        placeholder="Ex. : plus festif, logo plus gros, date en jaune"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
      />
      <button onClick={send} disabled={busy}>
        {busy ? "Retouche en cours…" : "Envoyer"}
      </button>
    </section>
  );
}
