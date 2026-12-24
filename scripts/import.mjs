import { unzipSync } from "fflate";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import catalog from "../src/lib/media.json" with { type: "json" };
const zip =
  process.argv[2] ?? homedir() + "/Downloads/Kilua-Homes-Plan-and-Images.zip";
const files = unzipSync(await readFile(zip), {
  filter: (file) =>
    /^assets\/\d+\.webp$/.test(file.name) && file.originalSize < 500000,
});
for (const { id, sha256 } of catalog) {
  const data = files["assets/" + id + ".webp"];
  if (!data || createHash("sha256").update(data).digest("hex") !== sha256)
    throw Error("Missing or changed original " + id);
}
await mkdir("public/assets", { recursive: true });
for (const { id } of catalog)
  await writeFile(
    "public/assets/" + id + ".webp",
    files["assets/" + id + ".webp"],
  );
console.log(
  "Verified and imported " + catalog.length + " private review assets",
);
