import type { Piste, PosterDoc } from "./types";
import { svgToDataUrl } from "./svgText";

/** Remplace les marqueurs {{VISUEL}} et {{SVG:id}} par les vraies sources. */
export function assembleDoc(doc: PosterDoc, visuel: string | null, calques: Piste["calquesSvg"]): PosterDoc {
  const byId = new Map(calques.map((c) => [c.id, c]));
  return {
    ...doc,
    pages: doc.pages.map((p) => ({
      ...p,
      children: p.children
        .map((el) => {
          if (el.src === "{{VISUEL}}") return visuel ? { ...el, src: visuel } : null;
          const m = el.src?.match(/^\{\{SVG:(.+)\}\}$/);
          if (m) {
            const c = byId.get(m[1]);
            return c ? { ...el, src: svgToDataUrl(c.svg), custom: { ...el.custom, svgLayerId: c.id } } : null;
          }
          return el;
        })
        .filter((el): el is NonNullable<typeof el> => el !== null),
    })),
  };
}
