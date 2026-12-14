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
})();
