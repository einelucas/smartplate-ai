import type { ActivityTypeValue } from "./options";
const ACTIVITY_MILO_IMAGES: Record<ActivityTypeValue, string> = {
  WALKING: "walking", RUNNING: "running", CYCLING: "cycling",
  STRENGTH: "strength", SWIMMING: "swimming", FOOTBALL: "football",
  SPORT: "sport", YOGA: "yoga", MOBILITY: "mobility", HIIT: "hiit", OTHER: "other",
};
export function activityMiloImage(type: ActivityTypeValue): string {
  return "/milo/activity-" + ACTIVITY_MILO_IMAGES[type] + ".webp";
}
export type MiloTipVariant = "welcome" | "food" | "water" | "exercise" | "wellbeing" | "progress";
/** Classifica somente o texto da dica existente, sem inferir novos dados de saúde. */
export function getMiloTipVariant(tip: string): MiloTipVariant {
  const text = tip.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/\b(agua|hidrat\w*|liquidos|garrafinha)\b/.test(text)) return "water";
  if (/\b(atividade fisica|exercici\w*|trein\w*|caminhad\w*|corrida|correr|musculacao|pedal\w*)\b/.test(text)) return "exercise";
  if (/\b(descans\w*|sono|dorm\w*|estresse|respir\w*|bem-estar|medit\w*)\b/.test(text)) return "wellbeing";
  if (/\b(parabens|conquist\w*|progresso|evolucao|consistencia|continue|motivacao|indo bem|indo muito bem|meta atingida)\b/.test(text)) return "progress";
  if (/\b(calori\w*|kcal|refeic\w*|aliment\w*|nutri\w*|proteina|dieta|frutas|vegetais|legumes)\b/.test(text)) return "food";
  return "welcome";
}
export function tipMiloImage(tip: string): string {
  return "/milo/tip-" + getMiloTipVariant(tip) + ".webp";
}
