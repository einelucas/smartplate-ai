import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ACTIVITY_TYPES } from "../lib/activity/options";
import { activityMiloImage, getMiloTipVariant } from "../lib/activity/milo";
test("every activity has a unique Milo illustration", () => {
  const paths = ACTIVITY_TYPES.map(({value}) => activityMiloImage(value));
  assert.equal(new Set(paths).size, 11);
  for (const path of paths) assert.ok(existsSync("public" + path), path);
});
test("Milo selects illustrations from the existing tip text", () => {
  assert.equal(getMiloTipVariant("Beba mais água hoje."), "water");
  assert.equal(getMiloTipVariant("Faça uma caminhada."), "exercise");
  assert.equal(getMiloTipVariant("Cuide do seu sono."), "wellbeing");
  assert.equal(getMiloTipVariant("Parabéns pela consistência!"), "progress");
  assert.equal(getMiloTipVariant("Registre suas refeições."), "food");
  assert.equal(getMiloTipVariant("Complete seu perfil."), "welcome");
  for (const v of ["water", "exercise", "wellbeing", "progress", "food", "welcome"]) assert.ok(existsSync("public/milo/tip-" + v + ".webp"));
});
