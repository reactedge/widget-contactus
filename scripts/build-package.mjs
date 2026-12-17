import { createHash } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";
import pkg from "../package.json" with { type: "json" };

// Reuse the adapter's ESM preset without cleaning the active store release.
const out = "dist/npm";
await build({
  configFile: "vite.npm.config.ts",
  publicDir: false,
  build: { outDir: out, emptyOutDir: true },
});

const manifest = JSON.parse(await readFile(out + "/widget-contactus.manifest.json", "utf8"));
const js = await readFile(out + "/index.js");
const css = await readFile(out + "/widget-contactus.css");
if (
  manifest.widget !== "contactus" || manifest.version !== pkg.version ||
  manifest.filename !== "index.js" || manifest.cssFilename !== "widget-contactus.css" ||
  manifest.hash !== "sha256-" + createHash("sha256").update(js).digest("base64") ||
  !js.length || !css.length
) {
  throw new Error("ContactUs package assets do not match the release manifest");
}

// Keep the preview independent of the client entry and browser integrations.
await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: out,
    emptyOutDir: false,
    lib: { entry: "api/ssr.tsx", formats: ["es"], fileName: () => "ssr.js" },
    rollupOptions: { external: ["react", "react/jsx-runtime"] },
  },
});
await copyFile("api/index.d.ts", out + "/index.d.ts");
await copyFile("api/ssr.d.ts", out + "/ssr.d.ts");

const metadata = {
  name: "@reactedge/contactus",
  version: pkg.version,
  description: "ReactEdge ContactUs for the Next.js adapter",
  repository: { type: "git", url: "git+https://github.com/reactedge/widget-contactus.git" },
  type: "module",
  files: ["ssr.js", "ssr.d.ts", "index.js", "index.d.ts", "widget-contactus.css"],
  exports: { "./ssr": { types: "./ssr.d.ts", default: "./ssr.js" }, ".": { types: "./index.d.ts", default: "./index.js" }, "./styles.css": "./widget-contactus.css" },
  publishConfig: { access: "public" },
  peerDependencies: pkg.peerDependencies,
};

await copyFile("scripts/npm-readme.md", out + "/README.md");
await writeFile(out + "/package.json", JSON.stringify(metadata, null, 2) + "\n");
