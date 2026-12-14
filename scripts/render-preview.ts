import fs from "node:fs/promises";
import { renderHtmlContent } from "./src/server/RenderHtml";
let html=await renderHtmlContent("static/index.html",{perServer:false});
// The browser-only preview has no accounts, payments or multiplayer API.
html=html.replace(/<script\b[^>]*\bsrc=["']https?:\/\/[^"']+["'][^>]*>\s*<\/script>/gi,"");
html=html.replace(/<script\b[^>]*\bid=["']HgWESkOz["'][^>]*>[\s\S]*?<\/script>/gi,"");
html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,"<title>مَجد</title>");
html=html.replace(/<link rel="apple-touch-icon"[^>]*>/i, '<link rel="apple-touch-icon" href="/majd/icon.png">');
html=html.replace(/window\.__loadThirdPartyScript = function \(src, attrs\) \{[\s\S]*?\n      \};/g,"window.__loadThirdPartyScript = function () {};");
html=html.replace("</body>",'<a href="https://github.com/naif00-cyber/Majd" class="majd-source-credit" style="display:block;text-align:center;width:100%;color:#b4c0b9;font-size:10px;padding:3px 8px">المصدر البرمجي · OpenFront والمساهمون · AGPL</a><style>body.in-game .majd-source-credit{display:none!important}</style></body>');
await fs.writeFile("static/index.html",html);
await fs.mkdir("static/majd", { recursive: true });
for (const asset of ["theme.css", "cover.webp", "tajawal.woff2", "OFL.txt"]) {
  await fs.copyFile(new URL(`../scripts/brand/${asset}`, import.meta.url), `static/majd/${asset}`);
}
await fs.copyFile("resources/icons/majd-touch.png", "static/majd/icon.png");
