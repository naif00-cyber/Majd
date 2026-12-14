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
   '      <button style="color:#fff" @click=${()=>{const k="majd-city-labels";localStorage.setItem(k,localStorage.getItem(k)==="off"?"on":"off");this.requestUpdate();}}>المدن</button>',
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
   '          <section dir="rtl" style="padding:12px;background:#102b28;border:1px solid #9e8758;border-radius:12px;margin-bottom:12px;color:#f4e8c8">',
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
   '      <header class="majd-header"><span>مَجد</span><button @click=${()=>window.showPage?.("page-settings")}>الإعدادات</button></header>',
   '      <section class="majd-hero"><div class="majd-emblem" aria-hidden="true"><svg viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#102b28"/><path fill="#d6b675" d="M116 341V190h41v-46h43v46h34v-71h44v71h34v-46h43v46h41v151H291v-57a35 35 0 0 0-70 0v57zM105 357h302v13H105z"/></svg></div><div class="majd-kicker">لعبة استراتيجية عربية</div><h1>مَجد</h1><p>ابنِ دولتك. طوّر اقتصادك. وسّع نفوذك.</p><div class="majd-version">الشرق الأوسط · التوسعة الكبرى</div></section>',
   '      <section class="majd-identity"><label>اسم القائد</label><username-input class="block w-full h-12"></username-input></section>',
   '      <game-mode-selector></game-mode-selector>',
   '      <section class="majd-features"><div><b>خريطة واقعية</b><small>تضاريس وأسماء عربية</small></div><div><b>اقتصاد وحروب</b><small>مصانع وموانئ وتحالفات</small></div></section>',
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
   '      <p>لعب فردي • اختر دولتك وطور اللعب</p>',
   '      <button class="majd-secondary" @click=${()=>window.showPage?.("page-settings")}>إعدادات اللعبة</button>',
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
 .majd-home{font-family:Arial,sans-serif;max-width:520px;margin:0 auto;width:100%;padding:20px 18px 32px;color:#f6eddb;box-sizing:border-box}
 .majd-header{display:flex;justify-content:space-between;align-items:center;color:#d6b675;font-size:23px;font-weight:bold}
 .majd-header button,.majd-secondary{border:1px solid #54736a;border-radius:10px;padding:10px 16px;font-size:14px;color:#e0e8df;background:#16362e}
 .majd-hero{text-align:center;padding:30px 10px 25px;border-bottom:1px solid #35534a;background:radial-gradient(ellipse at 50% 25%,#24483b,transparent 68%)}
 .majd-emblem{width:100px;height:100px;margin:auto;box-shadow:0 12px 50px #0005;border:1px solid #b79b60;border-radius:20px;overflow:hidden}.majd-emblem svg{width:100%}
 .majd-kicker{font-size:12px;color:#d6b675;margin-top:18px}.majd-hero h1{font-size:64px;font-weight:900;margin:0;line-height:1.2;color:#efd4a0}.majd-hero p{font-size:15px;color:#c7d6ca;margin:10px 0 18px}.majd-version{font-size:12px;color:#a6b9ac}
 .majd-identity{padding:14px 0}.majd-identity label{display:block;font-size:13px;color:#c5d5c7;margin-bottom:6px}
 .majd-actions{display:grid;gap:9px;text-align:center}.majd-play{display:flex;justify-content:space-between;align-items:center;padding:18px;border-radius:13px;background:#d6b675;color:#122b24;font-size:22px;font-weight:800;width:100%;border:1px solid #efdbac}.majd-play:disabled{opacity:.5}.majd-actions p{font-size:12px;color:#abbdb1;margin:0 0 8px}
 .majd-features{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}.majd-features div{padding:13px;border:1px solid #34554a;background:#102c25;border-radius:10px}.majd-features b,.majd-features small{display:block}.majd-features b{font-size:14px}.majd-features small{font-size:11px;color:#a7b9ac;margin-top:5px}
 .majd-footer{font-size:11px;text-align:center;color:#8da399;padding:25px 0}
 .in-game [data-control-panel]{background-color:#102b28!important}
 .in-game unit-display button{border-color:#526f60!important}
 @media(min-width:800px){.majd-home{padding-top:40px}.majd-hero{padding-top:45px}}
 </style></head>`);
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
  '    if(!p || !p.isAlive()) return nothing;',
  '    const cities=p.units(UnitType.City).filter(u=>!u.isUnderConstruction()).sort((a,b)=>a.id()-b.id());',
  '    const e=majdEconomy(p.totalUnitLevels(UnitType.City),p.totalUnitLevels(UnitType.Factory),p.totalUnitLevels(UnitType.Port));',
  '    const capital=cities[0];',
  '    return html`<div dir="rtl" style="color:#e9d4a1;background:#102b28;border:1px solid #7b6949;border-radius:8px;padding:5px 8px;font-size:11px">',
  '      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px"><b>${p.displayName()}</b><span>${capital?"العاصمة: أول مدينة قائمة":"ابنِ مدينة لتأسيس العاصمة"}</span><button style="color:#fff" @click=${()=>{const k="majd-city-labels";localStorage.setItem(k,localStorage.getItem(k)==="off"?"on":"off");this.requestUpdate();}}>المدن</button></div>',
  '      <div style="display:flex;justify-content:space-between;gap:5px;margin-top:5px"><span>نفط ${e.oil*10}/ث</span><span>طاقة ${e.energy}%</span><span>دخل إنتاجي +${e.income*10}/ث</span></div>',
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

})();
