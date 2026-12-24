import { build } from "esbuild"
import {
  readdirSync,
  readFileSync as read,
  writeFileSync as write,
  mkdirSync as mkdir,
} from "node:fs"
import { zipSync, strToU8 } from "fflate"
// Fail a build if a new Han character would silently use a system face.
const coverage = read("src/fonts/coverage.txt", "utf8")
const sources = readdirSync("src")
  .filter((name) => /\.(js|html|css)$/.test(name))
  .map((name) => "src/" + name)
for (const folder of readdirSync("levels", { withFileTypes: true })) {
  if (!folder.isDirectory()) {
    continue
  }
  const dir = "levels/" + folder.name
  for (const name of readdirSync(dir)) {
    if (name === "combat.js" || name === "level.js" || name === "stag.js") {
      sources.push(dir + "/" + name)
    }
  }
}
for (const path of sources) {
  const text = read(path, "utf8")
  const missing = [...new Set(text.match(/[\u3400-\u9fff]/gu) || [])].filter((c) => !coverage.includes(c))
  if (missing.length) {
    throw new Error(path + " uses characters missing from the bundled fonts in src/fonts/: " + missing.join(""))
  }
}
const fonts = [
  ["Field", "Inter", "100 950"],
  ["Han", "Sans-Bold", "100 799"],
  ["Han", "Sans-Black", "800 950"],
  ["Song", "Serif-Bold", "100 950"],
]
  .map(([family, file, weight]) => {
    const data = read("src/fonts/" + file + ".woff2").toString("base64")
    return `@font-face{font-family:${family};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2")}`
  })
  .join("\n")
const packageGame = process.argv.includes("--package")
if (packageGame) {
  mkdir("release", { recursive: true })
}
const notices = Object.fromEntries(
  ["THREE", "FONT", "FFLATE", "AUDIO"].map((x) => [x + "-LICENSE.txt", read(x + "-LICENSE.txt")]),
)
notices["LICENSE.txt"] = read("LICENSE")
for (const mobile of packageGame ? [false, true] : [false]) {
  const result = await build({
    entryPoints: ["src/main.js"],
    bundle: true,
    format: "iife",
    target: mobile ? ["safari13.1", "chrome119"] : "es2022",
    minify: true,
    charset: "utf8",
    write: false,
    legalComments: "none",
    define: { MOBILE: String(mobile) },
  })
  const js = result.outputFiles[0].text,
    css = fonts + read("src/hud.css", "utf8") + read("src/extra.css", "utf8")
  const html = read("src/page.html", "utf8")
    .replace("开始游戏", mobile ? "开始" : "开始游戏")
    .replace("<!--code-->", () =>
      mobile
        ? '<script defer src="./app.js"></script>'
        : "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</script>",
    )
    .replace("<!--style-->", () =>
      mobile ? '<link rel="stylesheet" href="./style.css">' : "<style>" + css + "</style>",
    )
  if (!mobile) {
    write("index.html", html)
  }
  if (!packageGame) {
    continue
  }
  const files = { ...notices, "index.html": strToU8(html) }
  if (mobile) {
    files["app.js"] = strToU8(js)
    files["style.css"] = strToU8(css)
  }
  const zip = zipSync(files, { level: 9, mtime: new Date(2025, 0, 1) })
  const file = "release/" + (mobile ? "superpower_dream_mobile" : "Superpower-Dream") + ".zip"
  const unpacked = Object.values(files).reduce((n, b) => n + b.length, 0)
  if (mobile ? Math.max(zip.length, unpacked) > 8388608 : zip.length > 30000000) {
    throw new Error(file + " exceeds the package size limit")
  }
  write(file, zip)
  console.log(file, zip.length, unpacked)
}
