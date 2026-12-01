/**
 * Édition « sans couture » des textes dans les calques SVG créatifs.
 * Le LLM garde le texte en vrai <text>/<textPath> avec data-edit-id : on remplace la chaîne
 * côté client à chaque frappe, sans appel IA, et on ajuste la longueur au tracé si besoin.
 */

export type SvgEditableText = { id: string; text: string };

const TEXT_RE = /<(text|textPath|tspan)\b([^>]*\bdata-edit-id="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g;

export function listEditableTexts(svg: string): SvgEditableText[] {
  const out: SvgEditableText[] = [];
  for (const m of svg.matchAll(TEXT_RE)) {
    // Ne garde que le texte direct (sans balises imbriquées).
    out.push({ id: m[3], text: decodeEntities(m[4].replace(/<[^>]+>/g, "")) });
  }
  return out;
}

/**
 * Remplace le texte d'un élément. Si l'élément porte un attribut textLength (texte calé sur un tracé),
 * on le conserve avec lengthAdjust="spacingAndGlyphs" pour que le nouveau texte épouse la même longueur.
 */
export function setEditableText(svg: string, id: string, value: string): string {
  return svg.replace(TEXT_RE, (full, tag: string, attrs: string, editId: string, inner: string) => {
    if (editId !== id) return full;
    // Conserve les balises imbriquées (ex. <textPath>) en ne remplaçant que leur contenu texte.
    const nested = inner.match(/^(\s*<[^>]+>)([\s\S]*?)(<\/[^>]+>\s*)$/);
    const content = nested ? `${nested[1]}${encodeEntities(value)}${nested[3]}` : encodeEntities(value);
    let newAttrs = attrs;
    if (/\btextLength=/.test(attrs) && !/\blengthAdjust=/.test(attrs)) newAttrs += ' lengthAdjust="spacingAndGlyphs"';
    return `<${tag}${newAttrs}>${content}</${tag}>`;
  });
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${typeof window === "undefined" ? Buffer.from(svg).toString("base64") : btoa(unescape(encodeURIComponent(svg)))}`;
}

export function dataUrlToSvg(src: string): string | null {
  const m = src.match(/^data:image\/svg\+xml(;base64)?,(.*)$/);
  if (!m) return null;
  return m[1] ? decodeURIComponent(escape(atob(m[2]))) : decodeURIComponent(m[2]);
}

function encodeEntities(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function decodeEntities(s: string) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
