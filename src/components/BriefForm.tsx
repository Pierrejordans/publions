"use client";
import { useState } from "react";
import { FORMATS, type Brief } from "@/lib/types";

const FIELDS: { key: keyof Brief; label: string; placeholder: string; required?: boolean }[] = [
  { key: "association", label: "Association", placeholder: "Les Amis du Jardin partagé", required: true },
  { key: "evenement", label: "Événement", placeholder: "Troc de graines et repas partagé", required: true },
  { key: "date", label: "Date et heure", placeholder: "Samedi 14 mars, 10 h à 17 h", required: true },
  { key: "lieu", label: "Lieu", placeholder: "Jardin des Lilas, 12 rue des Écoles", required: true },
  { key: "public", label: "Pour qui ?", placeholder: "Familles du quartier, débutants bienvenus" },
  { key: "ton", label: "Ambiance souhaitée", placeholder: "Joyeux, printanier, un peu artisanal" },
  { key: "infosObligatoires", label: "Infos à faire figurer", placeholder: "Gratuit. Contact : 06 12 34 56 78" },
];

export function BriefForm({ onSubmit, disabled }: { onSubmit: (b: Brief) => void; disabled?: boolean }) {
  const [brief, setBrief] = useState<Partial<Brief>>({ format: "affiche-a3" });
  return (
    <form
      className="brief"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(brief as Brief);
      }}
    >
      <h1>De quoi avez-vous besoin ?</h1>
      {FIELDS.map((f) => (
        <label key={f.key}>
          {f.label}
          <input
            required={f.required}
            placeholder={f.placeholder}
            value={(brief[f.key] as string) ?? ""}
            onChange={(e) => setBrief({ ...brief, [f.key]: e.target.value })}
          />
        </label>
      ))}
      <label>
        Format
        <select value={brief.format} onChange={(e) => setBrief({ ...brief, format: e.target.value as Brief["format"] })}>
          {Object.entries(FORMATS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={disabled}>
        Proposer 3 pistes
      </button>
    </form>
  );
}
