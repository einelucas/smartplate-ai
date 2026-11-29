import type { StoryInput, WeeklyStory } from "./story";
import { midnightLogo, midnightMilo } from "./story-week-midnight-assets";
import { toUtcDateOnly } from "@/lib/community/dates";

// Figma: Semana / Preview, node 6:167. All coordinates use the native 1080 × 1920 canvas.
const C = { bg: "#0B3820", white: "#FFFFFF", ink: "#0D1714", green: "#24A844", mint: "#E8F7EC", pale: "#F4FBF6", muted: "#61716A", yellow: "#FFCC33", upcoming: "#A7B9AE", today: "#FFF9E8" } as const;
const labels = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c] ?? c));
const t = (x: number, y: number, value: unknown, size: number, color: string, weight = 600, anchor = "start", spacing = 0) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" letter-spacing="${spacing}">${esc(value)}</text>`;
const rect = (x: number, y: number, w: number, h: number, radius: number, fill: string, stroke?: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3"` : ""}/>`;
const badgePath = "M24 3 C29 3 30 8 34 8 C40 8 40 14 43 18 C47 22 45 27 42 31 C41 37 36 38 31 40 C27 46 21 46 17 41 C11 40 8 37 7 31 C2 27 2 22 6 18 C7 12 11 9 17 8 C20 4 21 3 24 3Z";

export function buildMidnightWeekStory(input: StoryInput & { week: WeeklyStory }): string {
  const w = input.week;
  const active = Math.max(0, Math.min(7, Math.trunc(w.activeDays) || 0));
  const remaining = 7 - active;
  const completion = Math.round(active / 7 * 100);
  const dates = new Set(w.activeDates ?? []);
  const start = toUtcDateOnly(w.start);
  const streak = typeof input.streak === "number" && Number.isFinite(input.streak) ? String(Math.max(0, Math.trunc(input.streak))) : "—";
  const remainingText = remaining === 0 ? "Você completou a semana!" : remaining === 1 ? "Falta 1 dia para completar a semana" : `Faltam ${remaining} dias para completar a semana`;
  const weekText = active === 1 ? "Você apareceu por você em 1 dia desta semana." : `Você apareceu por você em ${active} dias desta semana.`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><g font-family="sans-serif">';
  svg += rect(0, 0, 1080, 1920, 0, C.bg);
  // Header — 64 px outer margin; exported logo is the exact Figma crop.
  svg += rect(64, 64, 952, 93, 47, C.white);
  svg += `<image x="96" y="75" width="390" height="72" href="${midnightLogo}" aria-label="SmartPlateAI"/>`;
  svg += t(992, 117, "MEU PROGRESSO", 20, C.green, 600, "end", 2);
  // Title block: explicit two-line break from the approved layout.
  svg += t(64, 350, "MINHA SEMANA", 24, C.yellow, 600, "start", 2);
  svg += t(64, 430, "Consistência também é uma", 70, C.white, 700);
  svg += t(64, 506, "conquista.", 70, C.white, 700);
  // Optional information remains private unless enabled, using otherwise empty space.
  if (input.name) svg += t(64, 566, Array.from(input.name).slice(0, 32).join(""), 28, C.white);
  if (input.showWeight && typeof input.currentWeight === "number" && Number.isFinite(input.currentWeight) && input.currentWeight > 0) {
    svg += t(64, input.name ? 608 : 566, "Peso atual: " + new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(input.currentWeight) + " kg", 28, C.white);
  }
  // Metric card — 520 × 276, radius 40. Seven progress segments.
  svg += rect(64, 747, 520, 276, 40, C.white);
  svg += t(92, 805, "DIAS REGISTRADOS", 20, C.green, 600, "start", 2);
  svg += rect(504, 771, 52, 52, 16, C.mint);
  svg += `<g transform="translate(514 781) scale(1.3333333333)" fill="none" stroke="${C.green}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18m-12 5 2 2 4-4"/></g>`;
  svg += t(92, 917, `${active} de 7`, 88, C.ink, 800);
  svg += rect(485, 863, 71, 46, 23, C.mint) + t(520.5, 894, completion + "%", 25, C.green, 800, "middle");
  for (let i = 0; i < 7; i++) svg += rect(92 + i * 67, 949, 59, 12, 6, i < active ? C.green : C.mint);
  svg += t(92, 994, remainingText, 22, C.muted);
  // Actual transparent Milo asset from the Figma instance; its artwork is 420 × 420.
  svg += `<image x="593" y="675" width="420" height="420" href="${midnightMilo}" aria-label="Milo"/>`;
  // Streak card — actual Monday to Sunday states, not mockup values.
  svg += rect(64, 1250, 952, 271, 40, C.white);
  svg += rect(88, 1277.5, 184, 166, 24, C.mint);
  svg += `<g transform="translate(151 1293.5) scale(1.2083333333 1.1923076923)"><path fill="${C.green}" d="M27 2c3 14-4 18-9 15-3-2-4-6-4-6C5 19 2 28 5 38c3 9 11 13 19 13 13 0 22-9 21-22C44 18 35 7 27 2Z"/><path fill="#FFFFFF" d="M29 24c1 8-5 8-9 11-6 5-2 12 5 12 9 0 12-11 4-23Z"/></g>`;
  svg += t(180, 1413, streak, streak.length > 4 ? 42 : 58, C.ink, 800, "middle");
  svg += t(296, 1298, "Sequência semanal", 29, C.ink);
  for (let i = 0; i < 7; i++) {
    const date = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    const done = dates.has(date) && date <= w.end;
    const today = date === w.end;
    const state = today ? (done ? "today-done" : "today") : done ? "done" : date > w.end ? "upcoming" : "missed";
    const x = 296 + i * (616 / 6);
    svg += `<g data-date="${date}" data-state="${state}">`;
    svg += rect(x, 1313, 80, 138, 40, done ? C.mint : today ? C.today : C.pale, today ? C.yellow : undefined);
    const color = done ? C.green : today ? C.yellow : C.upcoming;
    svg += `<g transform="translate(${x + 18} 1344.5) scale(0.9166666667)"><path d="${badgePath}" fill="${today && !done ? "none" : color}" stroke="${color}" stroke-width="3"/>`;
    if (done) svg += '<path d="m15 24 6 6 12-13" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    svg += "</g>" + t(x + 40, 1415, labels[i], 19, done || today ? C.ink : C.muted, 600, "middle") + "</g>";
  }
  svg += t(88, 1489, weekText, 22, C.ink);
  // Consideração do Milo — approved footer geometry and exact wording.
  svg += rect(64, 1691, 952, 165, 40, C.mint);
  svg += rect(92, 1729.5, 88, 88, 24, C.white);
  svg += `<g transform="translate(109 1746.5) scale(1.125)"><path fill="${C.green}" d="M20 9C10 12 5 19 5 29c0 6 4 10 10 10s10-4 10-10c0-5-4-9-9-9 1-4 3-7 7-9zm22 0c-10 3-15 10-15 20 0 6 4 10 10 10s10-4 10-10c0-5-4-9-9-9 1-4 3-7 7-9z"/></g>`;
  svg += t(204, 1733, "CONSIDERAÇÃO DO MILO", 19, C.green, 800);
  svg += t(204, 1784, "“O segredo não foi perfeição. Foi voltar.”", 36, C.bg, 800);
  svg += t(204, 1826, "— Milo", 23, C.green);
  return svg + "</g></svg>";
}
