import fs from "node:fs/promises";
import { renderHtmlContent } from "./src/server/RenderHtml";
let html=await renderHtmlContent("static/index.html",{perServer:false});
// The browser-only preview has no accounts, payments or multiplayer API.
html=html.replace(/<script\b[^>]*\bsrc=["']https?:\/\/[^"']+["'][^>]*>\s*<\/script>/gi,"");
html=html.replace(/<script\b[^>]*\bid=["']HgWESkOz["'][^>]*>[\s\S]*?<\/script>/gi,"");
html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,"<title>MAJD | مجد — Single-player preview</title>");
html=html.replace("</body>",'<a href="https://github.com/naif00-cyber/Majd" style="position:fixed;bottom:0;left:0;z-index:20;background:#172630;color:#fff;font-size:11px;padding:3px 8px">MAJD preview · © OpenFront and Contributors · Source (AGPL)</a></body>');
await fs.writeFile("static/index.html",html);
