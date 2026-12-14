import fs from 'node:fs';
import path from 'node:path';
(function install(){
 const root=process.argv[2];
 function patch(p,fn){const f=path.join(root,p),s=fs.readFileSync(f,'utf8'),t=fn(s);if(s===t)throw Error('Missing MAJD patch anchor '+p);fs.writeFileSync(f,t);}
 function rep(s,a,b){if(!s.includes(a))throw Error('Missing anchor '+a.slice(0,100));return s.replace(a,b);}
 patch('packages/engine/src/execution/PlayerExecution.ts',s=>rep(s,'const goldFromWorkers = this.config.goldAdditionRate(this.player);', 'const industrialIncome = BigInt(this.player.unitCount(UnitType.Factory)) * 45n + BigInt(this.player.unitCount(UnitType.Port)) * 20n;\n    const goldFromWorkers = this.config.goldAdditionRate(this.player) + industrialIncome;'));
 patch('src/client/hud/layers/ControlPanel.ts',s=>{
  s=rep(s,'GameMode, GameType, Gold','GameMode, GameType, Gold, UnitType');
  s=rep(s,'${this.renderNotification()}','${this.renderNotification()}\n        ${this.renderMajdIndustry()}');
  return rep(s,'  render() {',[
   '  private renderMajdIndustry() {',
   '    const p=this.game?.myPlayer();',
   '    if (!p || !p.isAlive()) return nothing;',
   '    const factories=p.units(UnitType.Factory).length, ports=p.units(UnitType.Port).length;',
   '    return html`<div dir="rtl" style="display:flex;justify-content:space-around;gap:8px;align-items:center;padding:5px 8px;color:#e9d4a1;background:#102b28;border:1px solid #7b6949;border-radius:7px;font-size:11px">',
   '      <span>مصانع: ${factories}</span><span>موانئ: ${ports}</span><span>دخل صناعي +${(factories*45+ports*20)*10}/ث</span>',
   '      <button aria-pressed=${localStorage.getItem("majd-city-labels")!=="off"} @click=${()=>{const k="majd-city-labels";localStorage.setItem(k,localStorage.getItem(k)==="off"?"on":"off");this.requestUpdate();}}>المدن</button>',
   '    </div>`;',
   '  }',
   '  render() {'].join('\n'));
 });
 patch('src/client/SinglePlayerModal.ts',s=>{
  s=rep(s,'@state() private bots: number = DEFAULT_OPTIONS.bots;',[
   '@state() private bots: number = DEFAULT_OPTIONS.bots;',
   '  @state() private majdCountryName = "";',
   '  private majdPreset(mode: string) {',
   '    this.gameMode = GameMode.FFA;',
   '    this.bots = mode === "kingdom" ? 35 : mode === "war" ? 100 : 60;',
   '    this.selectedDifficulty = mode === "war" ? Difficulty.Hard : Difficulty.Easy;',
   '    this.startingGold = mode === "economy" || mode === "kingdom";',
   '    this.startingGoldValue = mode === "economy" ? 2 : 0.5;',
   '    this.maxTimer = false;',
   '    this.compactMap = true;',
   '    this.requestUpdate();',
   '  }'].join('\n'));
  s=rep(s,'          <game-config-settings',[
   '          <section class="majd-panel" style="margin-bottom:12px">',
   '             <h3 style="font-weight:700;margin-bottom:8px">تأسيس الدولة</h3>',
   '             <input maxlength="24" placeholder="اسم دولتك" .value=${this.majdCountryName} @input=${(e: Event)=>this.majdCountryName=(e.target as HTMLInputElement).value} style="width:100%;padding:8px;background:#183b35;border-radius:6px;color:white;margin-bottom:10px" />',
   '             <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">',
   '              ${[["unite","توحيد الجزيرة"],["kingdom","الممالك"],["war","الحرب الكبرى"],["economy","الاقتصاد"]].map(([id,title])=>html`<button type="button" style="padding:8px;border:1px solid #9e8758;border-radius:7px" @click=${()=>this.majdPreset(id)}>${title}</button>`)}',
   '             </div>',
   '             <div style="font-size:11px;margin-top:8px">اختر اسم الدولة ثم نقطة البداية على الخريطة.</div>',
   '          </section>',
   '          <game-config-settings'].join('\n'));
  s=rep(s,'username: resolvedName.name,\n              clanTag: this.resolveClanTag(usernameInput, this.gameMode),','username: this.majdCountryName.trim().slice(0,24) || resolvedName.name,\n              clanTag: this.resolveClanTag(usernameInput, this.gameMode),');
  return s.replace('compactMap: false,','compactMap: true,');
 });
 patch('src/client/render/gl/Renderer.ts',s=>rep(s,'    const compositingActive = this.isLightCompositingActive();', '    // One visual day every four minutes; simulation unaffected.\n    this.settings.lighting.ambient = 0.72 + 0.28 * Math.cos(performance.now() * Math.PI / 120000);\n    const compositingActive = this.isLightCompositingActive();'));
 const cfg=path.join(root,'src/client/render/gl/render-settings.json'),o=JSON.parse(fs.readFileSync(cfg,'utf8'));o.lighting.enabled=true;fs.writeFileSync(cfg,JSON.stringify(o,null,2));
 patch('src/client/render/gl/passes/name-pass/index.ts',s=>{
  s='import majdCities from "./majd-cities.json";\n'+s;
  s=rep(s,'private arabicCanvas: HTMLCanvasElement | null = null;','private arabicCanvas: HTMLCanvasElement | null = null;\n  private majdMapWidth=0;\n  private majdMapHeight=0;');
  s=rep(s,'    this.gl = gl;','    this.gl = gl;\n    this.majdMapWidth=header.mapWidth;\n    this.majdMapHeight=header.mapHeight;');
  return rep(s,'    const now=performance.now()/1000;',`    if(localStorage.getItem("majd-city-labels")!=="off" && Math.abs(this.majdMapWidth/this.majdMapHeight-majdCities.width/majdCities.height)<0.01){
      const scaleX=this.majdMapWidth/majdCities.width, scaleY=this.majdMapHeight/majdCities.height;
      const zoom=Math.hypot(m[0],m[3])*rect.width/2;
      if(zoom>0.60){
        ctx.font="600 11px Arial,sans-serif";ctx.lineWidth=3;ctx.strokeStyle="#172723";ctx.fillStyle="#e8d9b5";
        const used: [number,number][]=[];
        for(const p of majdCities.places){
          const x=p.x*scaleX,y=p.y*scaleY;
          const px=(m[0]*x+m[3]*y+m[6]+1)*rect.width/2,py=(1-m[1]*x-m[4]*y-m[7])*rect.height/2;
          if(px<8||px>rect.width-8||py<8||py>rect.height-8||used.some(([a,b])=>Math.abs(a-px)<85&&Math.abs(b-py)<25))continue;
          used.push([px,py]);ctx.beginPath();ctx.arc(px,py,2.5,0,Math.PI*2);ctx.fill();ctx.strokeText(p.name,px,py+11);ctx.fillText(p.name,px,py+11);
        }
      }
    }
    const now=performance.now()/1000;`);
 });
 for(const lang of ['en','ar']){
  const p=path.join(root,'resources/lang',lang+'.json'),o=JSON.parse(fs.readFileSync(p,'utf8'));
  if(o.map)o.map.world=lang==='ar'?'جزيرة العرب والشرق الأوسط':'Arabia & Middle East';fs.writeFileSync(p,JSON.stringify(o,null,2));
 }
 console.log('MAJD expansion: fixed geographic labels, industry income, country identity, game presets, day/night');

 patch('src/client/LangSelector.ts',s=>rep(s,'const userLang = this.getClosestSupportedLang(savedLang ?? browserLocale);','const userLang = this.getClosestSupportedLang(savedLang ?? (browserLocale && "ar"));').replace('    document.title = this.translateText("main.title") ?? document.title;','    document.documentElement.lang = this.currentLang;\\n    document.title = "مَجد";'.replace('\\n','\n')));
 patch('src/client/components/PlayPage.ts',s=>{
  s=rep(s,'  render() {','  render() {\n    if (location.hostname.endsWith("onrender.com")) return this.renderMajdHome();');
  return rep(s,'  createRenderRoot() {',[
   '  private renderMajdHome() {',
   '    return html`<div id="page-play" class="majd-home" dir="rtl">',
   '      <token-login class="absolute"></token-login><rewards-modal class="absolute"></rewards-modal>',
   '      <header class="majd-header"><img src="/majd/icon.png" alt=""><button @click=${()=>window.showPage?.("page-settings")}>الإعدادات</button></header>',
   '      <section class="majd-hero"><div class="majd-kicker">الشرق الأوسط</div><h1>مَجد</h1><p>أسّس دولتك، وقُدها إلى النصر.</p></section>',
   '      <section class="majd-identity"><label>اسم القائد</label><username-input class="block w-full h-12"></username-input></section>',
   '      <game-mode-selector></game-mode-selector>',
   '      <footer class="majd-footer"><a href="https://github.com/naif00-cyber/Majd">المصدر المفتوح · AGPL</a> · مبنية على OpenFront</footer>',
   '    </div>`;',
   '  }',
   '  createRenderRoot() {'].join('\n'));
 });
 patch('src/client/GameModeSelector.ts',s=>{
  s=rep(s,'  render() {\n    const ffa',[
   '  render() {',
   '    if(location.hostname.endsWith("onrender.com")) return html`<section class="majd-actions" dir="rtl">',
   '      <button class="majd-play" ?disabled=${!this.inputValid || this.inLobby} @click=${this.openSinglePlayerModal}>ابدأ اللعب <span>←</span></button>',
   '    </section>`;',
   '    const ffa'].join('\n'));
  return rep(s,'    this.openLobbyFeed();','    if(!location.hostname.endsWith("onrender.com")) this.openLobbyFeed();');
 });
 patch('src/client/render/gl/passes/name-pass/index.ts',s=>rep(s,'if(size<7 || px< -100','if(size<2 || px< -100').replace('if(zoom>0.60){','if(zoom>0.14){').replace('Math.max(9,size)','Math.max(10,size)'));
 const htmlPath=path.join(root,'index.html');let h=fs.readFileSync(htmlPath,'utf8');
 h=h.replace('<html lang="en"','<html lang="ar"').replace('</head>',`<script>try{if(localStorage.getItem("majd-arabic-v1")!=="1"){localStorage.setItem("lang","ar");localStorage.setItem("majd-arabic-v1","1")}}catch(e){}</script>
 <style>
 html body:not(.in-game){background:#0b211e!important}
 body:not(.in-game):not(.page-open) desktop-nav-bar,body:not(.in-game) homepage-promos,body:not(.in-game) steam-wishlist,body:not(.in-game) steam-wishlist-button,body:not(.in-game) desktop-status-bar,body:not(.in-game) #hex-grid{display:none!important}
 </style><link rel="stylesheet" href="/majd/theme.css"></head>`);
 fs.writeFileSync(htmlPath,h);
 for(const lang of ['en','ar']){const p=path.join(root,'resources/lang',lang+'.json'),j=JSON.parse(fs.readFileSync(p,'utf8'));if(j.main)j.main.title='مَجد';fs.writeFileSync(p,JSON.stringify(j,null,2));}


 // This model is deterministic and shared between engine and HUD.
 const model = [
 'export function majdEconomy(cities: number, factories: number, ports: number) {',
 '  const oil = ports * 8 + factories * 3;',
 '  const capacity = 12 + cities * 4 + factories * 2;',
 '  const demand = 6 + cities * 2 + factories * 5 + ports * 2;',
 '  const energy = Math.min(100, Math.floor(100 * capacity / Math.max(1,demand)));',
 '  const income = Math.floor((factories * 45 + ports * 20 + oil * 3) * energy / 100) + (cities > 0 ? 30 : 0);',
 '  return {oil,capacity,demand,energy,income};',
 '}',
 ].join('\n');
 fs.writeFileSync(path.join(root,'packages/engine-lib/src/MajdEconomy.ts'),model);
 patch('packages/engine/src/execution/PlayerExecution.ts',s=>{
  s='import { majdEconomy } from "@openfront/engine-lib/MajdEconomy";\n'+s;
  return rep(s,'const industrialIncome = BigInt(this.player.unitCount(UnitType.Factory)) * 45n + BigInt(this.player.unitCount(UnitType.Port)) * 20n;',[
  'const completedLevels = (type: UnitType) => this.player.units(type).reduce((sum,u)=>sum+(u.isUnderConstruction()?0:u.level()),0);',
  '    const economy = majdEconomy(completedLevels(UnitType.City),completedLevels(UnitType.Factory),completedLevels(UnitType.Port));',
  '    const industrialIncome = BigInt(economy.income);'].join('\n'));
 });
 patch('src/client/hud/layers/ControlPanel.ts',s=>{
  s='import { majdEconomy } from "@openfront/engine-lib/MajdEconomy";\n'+s;
  const i=s.indexOf('  private renderMajdIndustry() {'),j=s.indexOf('  render() {',i);
  if(i<0||j<0)throw Error('industry HUD anchor');
  return s.slice(0,i)+[
  '  private renderMajdIndustry() {',
  '    const p=this.game?.myPlayer();',
  '    if(!p?.isAlive() || typeof p.units !== "function") return nothing;',
  '    const cities=p.units(UnitType.City).filter(u=>!u.isUnderConstruction());',
  '    const levels = (type: UnitType) => p.units(type).reduce((sum,u)=>sum+(u.isUnderConstruction()?0:u.level()),0);',
  '    const e=majdEconomy(levels(UnitType.City),levels(UnitType.Factory),levels(UnitType.Port));',
  '    const capital=cities.reduce<(typeof cities)[number] | undefined>((first,city)=>!first || city.id()<first.id()?city:first,undefined);',
  '    return html`<div class="majd-panel majd-economy">',
  '      <div class="majd-economy-line"><b>${p.displayName()}</b><span>${capital?"العاصمة: أول مدينة قائمة":"ابنِ مدينة لتأسيس العاصمة"}</span><button aria-pressed=${localStorage.getItem("majd-city-labels")!=="off"} @click=${()=>{const k="majd-city-labels";localStorage.setItem(k,localStorage.getItem(k)==="off"?"on":"off");this.requestUpdate();}}>المدن</button></div>',
  '      <div class="majd-economy-line"><span>نفط ${e.oil*10}/ث</span><span>طاقة ${e.energy}%</span><span>دخل إنتاجي +${e.income*10}/ث</span></div>',
  '    </div>`;',
  '  }',''].join('\n')+s.slice(j);
 });
 patch('src/client/SinglePlayerModal.ts',s=>{
  s=rep(s,'@state() private majdCountryName = "";','@state() private majdCountryName = "";\n  @state() private majdColor = "#27765a";\n  @state() private majdFlag = "sa";');
  s=rep(s,'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">',[
  '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0 14px">',
  ' <label>لون الدولة <input type="color" .value=${this.majdColor} @input=${(e:Event)=>this.majdColor=(e.target as HTMLInputElement).value} /></label>',
  ' <label>العلم <select style="background:#183b35" .value=${this.majdFlag} @change=${(e:Event)=>this.majdFlag=(e.target as HTMLSelectElement).value}>${[["sa","السعودية"],["kw","الكويت"],["bh","البحرين"],["qa","قطر"],["ae","الإمارات"],["om","عُمان"],["ye","اليمن"],["iq","العراق"],["eg","مصر"],["jo","الأردن"],["sy","سوريا"],["ir","إيران"]].map(([id,n])=>html`<option value=${id}>${n}</option>`)}</select></label>',
  '</div>',
  '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">'].join('\n'));
  return rep(s,'clanTag: this.resolveClanTag(usernameInput, this.gameMode),\n              cosmetics,','clanTag: this.resolveClanTag(usernameInput, this.gameMode),\n              cosmetics: {...cosmetics,color:{color:this.majdColor},flag:assetUrl("flags/"+this.majdFlag+".svg")},');
 });

 // The static host has no account API. Keep the worker's native snapshot format.
 patch('src/client/hud/layers/SettingsModal.ts',s=>{
  s=rep(s,'responseHasLinkedIdentity(lastUserMeResponse()?.response ?? false)','(location.hostname.endsWith("onrender.com") || responseHasLinkedIdentity(lastUserMeResponse()?.response ?? false))');
  return rep(s,'      const map = game.config().gameConfig().gameMap;',[
   '      if (location.hostname.endsWith("onrender.com")) {',
   '        const url = URL.createObjectURL(new Blob([new Uint8Array(snapshot)], { type: "application/octet-stream" }));',
   '        const link = document.createElement("a");',
   '        link.href = url;',
   '        link.download = `MAJD-${game.ticks()}.majd`;',
   '        link.click();',
   '        setTimeout(() => URL.revokeObjectURL(url), 30_000);',
   '        this.saveStatus = "saved";',
   '        return;',
   '      }',
   '      const map = game.config().gameConfig().gameMap;',
  ].join('\n'));
 });
 patch('src/client/SinglePlayerModal.ts',s=>{
  s=rep(s,'  private async startSavedGame(id: string, shared: boolean) {','  private async startSavedGame(id: string, shared: boolean, localFile?: File) {');
  s=rep(s,'clientID: human.clientID,\n                username: resolvedName.name,','clientID: human.clientID,\n                username: localFile ? human.name : resolvedName.name,');
  s=rep(s,'const snapshot = await downloadSavedGame(id, shared);','const snapshot = localFile ? new Uint8Array(await localFile.arrayBuffer()) : await downloadSavedGame(id, shared);');
  return rep(s,'          <game-config-settings',[
   '          ${location.hostname.endsWith("onrender.com") ? html`',
   '            <label class="majd-panel majd-import">',
   '              استكمال مباراة من ملف',
   '              <input type="file" accept=".majd" @change=${(event: Event) => {',
   '                const input = event.currentTarget as HTMLInputElement;',
   '                const file = input.files?.[0];',
   '                if (file) void this.startSavedGame(file.name, false, file);',
   '                input.value = "";',
   '              }}>',
   '            </label>` : null}',
   '          <game-config-settings',
  ].join('\n'));
 });

 const arabicFile = path.join(root, "resources/lang/ar.json");
 const arabic = JSON.parse(fs.readFileSync(arabicFile, "utf8"));
 const translations = JSON.parse(fs.readFileSync(new URL("./brand/ar.json", import.meta.url), "utf8"));
 function mergeTranslations(original, updates) {
  for (const [key, value] of Object.entries(updates)) {
   if (typeof value === "object") mergeTranslations(original[key] ??= {}, value);
   else original[key] = value;
  }
 }
 mergeTranslations(arabic, translations);
 fs.writeFileSync(arabicFile, JSON.stringify(arabic, null, 2));

 patch('src/client/components/baseComponents/Modal.ts',s=>rep(s,'<section class="${sectionClass}">','<section part="surface" class="${sectionClass}">'));
 patch('src/client/Main.ts',s=>rep(s,'        if (hasPrebuiltStart) {\n          return this.usernameInput?.resolvedName() ?? fallbackPlayerName();',[
  '        if (hasPrebuiltStart) {',
  '          const country = lobby.source === "singleplayer" ? lobby.gameStartInfo?.players[0]?.username : undefined;',
  '          if (country) return { name: country, verified: false };',
  '          return this.usernameInput?.resolvedName() ?? fallbackPlayerName();',
 ].join('\n')));

 patch('src/client/GameModeSelector.ts',s=>{
 s=rep(s,'@click=${this.openSinglePlayerModal}>ابدأ اللعب','@click=${this.openMajdSolo}>العب الآن');
 s=rep(s,'?disabled=${!this.inputValid || this.inLobby} @click=${this.openMajdSolo}','?disabled=${this.majdOpening || this.inLobby} @click=${this.openMajdSolo}');
 s=rep(s,'<span>←</span></button>','<span>${this.majdOpening ? "جارٍ الفتح…" : "←"}</span></button><p role="status" style="font-size:13px;color:#e6c79b">${this.majdOpenError}</p>');
 return rep(s,'  private openSinglePlayerModal = () => this.openSinglePlayer();',[
 '  @state() private majdOpening = false;',
 '  @state() private majdOpenError = "";',
 '  private openMajdSolo = async () => {',
 '    if(this.majdOpening || this.inLobby) return;',
 '    this.majdOpening=true; this.majdOpenError="";',
 '    let timer: ReturnType<typeof setTimeout> | undefined;',
 '    try {',
 '      await Promise.race([import("./SinglePlayerModal"),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error("Modal load timeout")),12000);})]);',
 '      const modal=document.querySelector<SinglePlayerModal>("single-player-modal");',
 '      if(!modal || typeof modal.open!=="function") throw new Error("Missing solo panel");',
 '      if(window.showPage) window.showPage("page-single-player"); else modal.open();',
 '      await modal.updateComplete;',
 '      if(!modal.isOpen()) modal.open();',
 '      if(!modal.isOpen()) throw new Error("Solo panel did not open");',
 '    } catch(e) {',
 '      console.error("MAJD solo entry",e);',
 '      window.showPage?.("page-play");',
 '      this.majdOpenError="تعذر فتح المباراة. اضغط مرة أخرى أو حدّث الصفحة.";',
 '    } finally { clearTimeout(timer); this.majdOpening=false; }',
 '  };',
 '  private openSinglePlayerModal = () => this.openSinglePlayer();'].join('\n'));
 });
 patch('src/client/SinglePlayerModal.ts',s=>{
 s=rep(s,'    const nameNow = () => usernameInput?.resolvedName() ?? fallbackPlayerName();',[
 '    const nameNow = () => usernameInput?.resolvedName() ?? fallbackPlayerName();',
 '    if(location.hostname.endsWith("onrender.com")) {',
 '      return {resolvedName:nameNow(),cosmetics:{}};',
 '    }'].join('\n'));
 s=rep(s,'  private awaitMidgameAd(): Promise<void> {','  private awaitMidgameAd(): Promise<void> {\n    if(location.hostname.endsWith("onrender.com")) return Promise.resolve();');
 s=rep(s,'<div class="flex flex-col h-full">','<div class="flex flex-col h-full majd-solo-layout">');
 s=rep(s,'class="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-6 pt-4 pb-6 mr-1 mx-auto w-full max-w-5xl"','class="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-6 pt-4 pb-6 mr-1 mx-auto w-full max-w-5xl majd-solo-options"');
 s=rep(s,'class="p-6 compact:py-3 border-t border-white/10 bg-black/20 shrink-0"','class="p-6 compact:py-3 border-t border-white/10 bg-black/20 shrink-0 majd-solo-start"');
 return s;
 });
 patch('src/client/components/baseComponents/Modal.ts',s=>rep(s,'              data-modal-scroll\n','              part="scroll" data-modal-scroll\n'));
 const hpath=path.join(root,'index.html');
 let mobileHtml=fs.readFileSync(hpath,'utf8');
 mobileHtml=mobileHtml.replace('</head>',`<style>
 body.page-open:not(.in-game) #page-single-player:not(.hidden),body.page-open:not(.in-game) #page-settings:not(.hidden){
 position:fixed!important;inset:0!important;width:100%!important;height:100vh!important;height:100dvh!important;max-height:100dvh!important;min-height:0!important;z-index:1000!important;background:#151714;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box;overflow:hidden!important;
 }
 #page-single-player>o-modal,#page-settings>o-modal{display:block;height:100%;min-height:0;width:100%}
 #page-single-player o-modal::part(surface),#page-settings o-modal::part(surface){min-height:0;max-height:100%;padding-bottom:0!important}
 #page-single-player o-modal::part(scroll),#page-settings o-modal::part(scroll){min-height:0;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
 #page-single-player .majd-solo-layout{height:auto!important;min-height:100%;display:flex;flex-direction:column}
 #page-single-player .majd-solo-options{overflow:visible!important;min-height:0;flex:1 0 auto;padding-inline:clamp(12px,4vw,24px)!important}
 #page-single-player .majd-solo-start{position:sticky;bottom:0;z-index:5;background:#20231e!important;padding:12px 16px!important}
 body.page-open:not(.in-game) .majd-source-credit{display:none!important}
 </style></head>`);
 fs.writeFileSync(hpath,mobileHtml);

})();
