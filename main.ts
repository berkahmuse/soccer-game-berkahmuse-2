// Hand-in program for Siaran Langsung FC.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit library, byte for byte reproducible.
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });

for (const part of ["game", "screenshots"]) {
  const from = join(repoRoot, part);
  if (!existsSync(from)) throw new Error("missing " + part + "/ in repository");
  cpSync(from, join(outputDir, part), { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Siaran Langsung FC handed in: dossier " + dossier.length + " bytes");
