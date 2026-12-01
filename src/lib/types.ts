import { z } from "zod";

/** Ce que le bénévole remplit : volontairement court. */
export const BriefSchema = z.object({
  association: z.string().min(1),
  evenement: z.string().min(1),
  date: z.string().min(1),
  lieu: z.string().min(1),
  public: z.string().default(""),
  ton: z.string().default(""),
  infosObligatoires: z.string().default(""), // prix, contact, site, mentions…
  format: z.enum(["affiche-a3", "flyer-a5", "post-carre", "story"]).default("affiche-a3"),
  logoUrl: z.string().optional(),
});
export type Brief = z.infer<typeof BriefSchema>;

/**
 * Document éditable = JSON Polotno (https://polotno.com/docs).
 * On ne valide que la structure de haut niveau : le LLM reste libre sur les calques.
 */
export const PolotnoElementSchema = z
  .object({
    id: z.string(),
    type: z.enum(["text", "image", "svg", "figure", "line"]),
    x: z.number(),
    y: z.number(),
    width: z.number().optional(),
    height: z.number().optional(),
    rotation: z.number().optional(),
    opacity: z.number().optional(),
    // text
    text: z.string().optional(),
    fontSize: z.number().optional(),
    fontFamily: z.string().optional(),
    fontWeight: z.string().optional(),
    fill: z.string().optional(),
    align: z.string().optional(),
    lineHeight: z.number().optional(),
    letterSpacing: z.number().optional(),
    // image / svg
    src: z.string().optional(),
    // métadonnées Publions (ignorées par Polotno)
    custom: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const PosterDocSchema = z.object({
  width: z.number(),
  height: z.number(),
  fonts: z.array(z.object({ fontFamily: z.string(), url: z.string().optional() })).default([]),
  pages: z
    .array(
      z.object({
        id: z.string(),
        background: z.string().default("#ffffff"),
        children: z.array(PolotnoElementSchema),
      }),
    )
    .min(1),
});
export type PosterDoc = z.infer<typeof PosterDocSchema>;

/** Une piste créative = un concept différent, pas une variante. */
export const PisteSchema = z.object({
  titre: z.string(),
  intention: z.string(), // en une phrase, ce que l'affiche doit faire ressentir
  palette: z.array(z.string()).min(2).max(6),
  typographies: z.array(z.string()).min(1).max(3), // Google Fonts
  promptImage: z.string(), // prompt FLUX pour le visuel principal (sans texte)
  // Calques créatifs libres en SVG (titre en courbe, lettrage, motifs). Le texte y reste du vrai <text>.
  calquesSvg: z
    .array(z.object({ id: z.string(), svg: z.string(), x: z.number(), y: z.number(), width: z.number(), height: z.number() }))
    .default([]),
  document: PosterDocSchema, // l'image principale est un calque image avec src = "{{VISUEL}}"
});
export type Piste = z.infer<typeof PisteSchema>;

export const PistesSchema = z.object({ pistes: z.array(PisteSchema).length(3) });

/** Rapport du juge visuel. */
export const JudgeReportSchema = z.object({
  scores: z.object({
    lisibilite: z.number().int().min(0).max(10), // lisible à 3 m
    hierarchie: z.number().int().min(0).max(10), // quoi / quand / où en 3 secondes
    infosCompletes: z.number().int().min(0).max(10),
    adequationTon: z.number().int().min(0).max(10),
    originalite: z.number().int().min(0).max(10),
    composition: z.number().int().min(0).max(10),
  }),
  verdict: z.enum(["publiable", "a_corriger"]),
  pointsForts: z.array(z.string()),
  corrections: z.array(
    z.object({
      calqueId: z.string(), // id de l'élément Polotno concerné, ou "global"
      probleme: z.string(),
      action: z.string(), // instruction précise et applicable
    }),
  ),
});
export type JudgeReport = z.infer<typeof JudgeReportSchema>;

export const FORMATS: Record<Brief["format"], { width: number; height: number; label: string }> = {
  "affiche-a3": { width: 1123, height: 1587, label: "Affiche A3 (portrait)" },
  "flyer-a5": { width: 794, height: 1123, label: "Flyer A5" },
  "post-carre": { width: 1080, height: 1080, label: "Post carré réseaux sociaux" },
  story: { width: 1080, height: 1920, label: "Story 9:16" },
};
