# Publions

Prototype de SaaS qui aide des bénévoles associatifs à créer des affiches, flyers et visuels réseaux sociaux
beaux et efficaces, co-construits avec l'IA, puis entièrement modifiables.

## Architecture (A + C)

```
Brief guidé ─► 3 pistes (LLM directeur artistique) ─► visuel FLUX + calques Polotno + calques SVG créatifs
            ─► rendu PNG ─► juge visuel (Claude) ─► corrections auto (2 tours max)
            ─► le bénévole choisit ─► éditeur Polotno intégré + chat de retouche ─► export
```

| Rôle | Brique | Fichier |
| --- | --- | --- |
| Directeur artistique | GLM 5.3 Flash via l'API Mistral (UE), compatible OpenAI | `src/lib/llm.ts`, `src/lib/prompts.ts` |
| Visuels | Black Forest Labs (FLUX), point d'accès UE `api.eu.bfl.ai` | `src/lib/flux.ts` |
| Juge visuel | Claude Opus 5.5 ou Sonnet 5.5, vision + sortie structurée (pas de point d'accès UE direct) | `src/lib/judge.ts` |
| Document éditable | JSON Polotno + calques SVG à texte éditable | `src/lib/types.ts`, `src/lib/svgText.ts` |
| Orchestration | Navigateur (rendu PNG via Polotno) + routes API Next.js | `src/lib/client/pipeline.ts`, `src/app/api/*` |
| Interface | Brief, choix des pistes, éditeur + panneau IA | `src/app/page.tsx`, `src/components/*` |

Principes :

- **Créativité non bridée** : les prompts fixent des objectifs (public, message, contraintes), jamais un style.
  Le directeur artistique doit proposer 3 concepts réellement différents.
- **Texte exact** : date, lieu, contact, prix sont toujours de vrais calques texte, jamais dans l'image.
- **Juge indépendant** : un autre modèle que le générateur regarde le rendu et cite les calques à corriger.
- **Édition totale** : le document maître est le JSON Polotno. Les calques SVG créatifs (titre en courbe,
  lettrage) gardent leur texte en vrai `<text>` avec `data-edit-id`, modifiable sans appel IA.

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés
npm run dev                  # http://localhost:3000
```

Clés nécessaires : Mistral (pour GLM 5.3 Flash), Black Forest Labs, Anthropic, Polotno (essai 30 jours).

## État et prochaines étapes

Squelette fonctionnel (compile et build), pas encore testé avec de vraies clés.

- [ ] Banc d'essai sur 10 briefs réels : qualité des pistes, accord juge / humain
- [ ] Endpoint FLUX 3 et images de référence (logo, photos de l'association)
- [ ] Saisie directe sur le canevas au double-clic pour les textes SVG (aujourd'hui : panneau latéral, mise à jour en direct)
- [ ] Contrôles automatiques avant le juge : contraste, débordement, OCR, orthographe
- [ ] Déclinaison automatique en flyer A5, post carré, story
- [ ] Comparaison par paires des 3 pistes
