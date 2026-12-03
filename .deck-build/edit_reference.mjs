import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation } from "@oai/artifact-tool";

const buildDir = path.dirname(fileURLToPath(import.meta.url));
const filename = process.argv[2];
const presentation = await Presentation.load(filename);
const slide = presentation.slides.items[10];
const label = "Fictional flood-route schematic, AI-generated";
const matches = slide.shapes.items.filter(shape => String(shape.text) === label);

if (process.argv.includes("--remove")) {
  if (matches.length !== 1) throw new Error("Expected exactly one selected line.");
  matches[0].delete();
} else if (matches.length > 0) {
  throw new Error("The selected line is still present.");
}

const preview = await presentation.export({slide, format:"png", scale:1});
const suffix = process.argv.includes("--remove") ? "edit" : "final";
await fs.writeFile(path.join(buildDir, `references-${suffix}.png`), Buffer.from(await preview.arrayBuffer()));
