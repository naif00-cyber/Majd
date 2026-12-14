import fs from 'node:fs';
import path from 'node:path';
const root=process.argv[2];
function edit(p,fn){const f=path.join(root,p),s=fs.readFileSync(f,'utf8'),t=fn(s);if(t===s)throw Error('Patch did not apply: '+p);fs.writeFileSync(f,t);}
edit('packages/engine-lib/src/configuration/Config.ts',s=>s.replace('return this._gameConfig.disabledUnits?.includes(unitType) ?? false;','return [UnitType.HydrogenBomb, UnitType.MIRV, UnitType.MIRVWarhead].includes(unitType) || (this._gameConfig.disabledUnits?.includes(unitType) ?? false);').replace('return { inner: 12, outer: 30 };','return { inner: 4, outer: 10 };'));
edit('packages/engine/src/execution/NukeExecution.ts',s=>s.replace('        owner.relinquish(tile);','        // Conventional strike: retain territory ownership.').replace(/      \/\/ Queue land tiles for batched water conversion[\s\S]*?mg.queueNukeImpact\(tile\);/,'      // Conventional missile: no permanent terrain or radiation effects.'));
edit('src/client/SinglePlayerModal.ts',s=>s.replace('bots: 400,','bots: 60,').replace('disabledUnits: [] as UnitType[],','disabledUnits: [UnitType.HydrogenBomb, UnitType.MIRV] as UnitType[],').replace('const custom =\n      download === undefined || typeof download === "string" ? null : download;','const custom = false as boolean ? (download === undefined || typeof download === "string" ? null : download) : null;').replace('? { gameMap: this.selectedMap }','? { gameMap: GameMapType.World }').replace('...(this.waterNukes ? { waterNukes: true } : {}),','').replace(/\.\.\.\(this\.doomsdayClock\s*\?\s*\{\s*doomsdayClock:\s*\{\s*enabled: true,\s*speed: this\.doomsdayClockSpeed,\s*\},\s*\}\s*:\s*\{\}\),/,''));
edit('src/client/components/map/MapPicker.ts',s=>s.replace('  listedMaps,','  listedMaps as originalListedMaps,').replace('const randomMap =','const listedMaps = originalListedMaps.filter(m => m.type === GameMapType.World);\nconst randomMap ='));
for(const lang of ['en','ar']){
 const p=path.join(root,'resources/lang',lang+'.json'), obj=JSON.parse(fs.readFileSync(p,'utf8'));
 function walk(o){for(const k of Object.keys(o)){if(o[k]&&typeof o[k]==='object')walk(o[k]);else if(typeof o[k]==='string'){let v=o[k];if(lang==='en')v=v.replace(/atom bombs?/gi,m=>m.endsWith('s')?'conventional missiles':'conventional missile').replace(/hydrogen bombs?/gi,'disabled missile').replace(/nuclear fallout/gi,'impact effects');else v=v.replace(/قنبلة نووية|قنبلة ذرية|القنبلة النووية|القنبلة الذرية/g,'صاروخ تقليدي').replace(/قنبلة هيدروجينية/g,'صاروخ معطّل');o[k]=v;if(k==='atom_bomb'||k==='build_atom_bomb')o[k]=lang==='ar'?'صاروخ تقليدي':'Conventional missile';if(k==='build_atom_bomb_desc')o[k]=lang==='ar'?'ضربة محدودة ضد الوحدات والقوات، لا تدمر الأرض.':'Limited conventional strike against units and troops; terrain remains intact.';}}}
 walk(obj);if(obj.map)obj.map.world=lang==='ar'?'شبه الجزيرة العربية':'Arabian Peninsula';
 if(obj.main)obj.main.title='مجد | MAJD';fs.writeFileSync(p,JSON.stringify(obj,null,2));
}
const p=path.join(root,'src/client/render/gl/render-settings.json'),o=JSON.parse(fs.readFileSync(p,'utf8'));o.fx.nukeRadiusAtom=10;o.passEnabled.falloutBloom=false;o.passEnabled.falloutLight=false;fs.writeFileSync(p,JSON.stringify(o,null,2));
console.log('MAJD Arabia rules applied');

// Arabic names are shaped by the browser's native text renderer, not the Latin GPU atlas.
edit('src/client/render/gl/passes/name-pass/index.ts',s=>s.replace('  private gl: WebGL2RenderingContext;', '  private arabicCanvas: HTMLCanvasElement | null = null;\n  private gl: WebGL2RenderingContext;').replace('const name = slot.static.displayName;', 'const rawName = slot.static.displayName;\n        const name = /[^\\x20-\\x7E]/.test(rawName) ? " ".repeat(Math.max(1,rawName.length)) : rawName;').replace('    this.iconProgram.draw(cameraMatrix, this.settings, this.vao, fadeOwnerID);','    this.iconProgram.draw(cameraMatrix, this.settings, this.vao, fadeOwnerID);\n    this.drawArabicNames(cameraMatrix);').replace('  dispose(): void {', `  private drawArabicNames(m: Float32Array): void {
    const base = this.gl.canvas;
    if (!(base instanceof HTMLCanvasElement)) return;
    const rect = base.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!this.arabicCanvas) {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden","true");
      c.style.cssText = "position:fixed;pointer-events:none;z-index:5";
      document.body.appendChild(c);
      this.arabicCanvas = c;
    }
    const c = this.arabicCanvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width*dpr), h = Math.round(rect.height*dpr);
    if(c.width!==w || c.height!==h){c.width=w;c.height=h;}
    c.style.left=rect.left+"px";c.style.top=rect.top+"px";
    c.style.width=rect.width+"px";c.style.height=rect.height+"px";
    const ctx=c.getContext("2d");
    if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,rect.width,rect.height);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";
    const now=performance.now()/1000;
    for(const slot of this.slots.values()){
      const name=slot.static.displayName;
      if(!slot.alive || !/[^\\x20-\\x7E]/.test(name))continue;
      const t=Math.max(0,Math.min(1,1-Math.exp(-this.settings.name.lerpSpeed*(now-slot.startTime))));
      const x=slot.srcX+(slot.tgtX-slot.srcX)*t;
      const y=slot.srcY+(slot.tgtY-slot.srcY)*t;
      const ws=slot.srcScale+(slot.tgtScale-slot.srcScale)*t;
      const px=(m[0]*x+m[3]*y+m[6]+1)*rect.width/2;
      const py=(1-m[1]*x-m[4]*y-m[7])*rect.height/2;
      const size=this.nameWorldScale(ws)*this.fontBase*Math.hypot(m[0],m[3])*rect.width/2;
      if(size<7 || px< -100 || px>rect.width+100 || py< -30 || py>rect.height+30)continue;
      const font=Math.min(72,Math.max(9,size));
      ctx.font="700 "+font+"px Arial, sans-serif";
      ctx.lineWidth=Math.max(1.5,font*0.10);
      ctx.strokeStyle="rgba(16,26,33,0.90)";ctx.fillStyle="#fff8df";
      ctx.strokeText(name,px,py);ctx.fillText(name,px,py);
    }
  }

  dispose(): void {
    this.arabicCanvas?.remove();
    this.arabicCanvas=null;`));
edit('src/client/render/gl/passes/fx-pass/FxSpritePass.ts',s=>s.replace('this.spawnNukeSprites(x, y, nukeRadius, now, unit.pos);','this.pushFx(x, y, FX_UNIT_EXPLOSION, now);\n        this.pushFx(x, y, FX_MINI_EXPLOSION, now);'));
const iconDir=path.join(root,'resources/images');
const missile=(color)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g fill="'+color+'"><path d="M36 4c-8 1-17 8-22 17l-8 3-3 10 11-3 4 4-3 10 10-4 3-8C37 28 44 19 44 10l-8-6z"/><path d="m11 36-7 8 10-5z"/></g><circle cx="31" cy="16" r="4" fill="#213247"/></svg>';
fs.writeFileSync(path.join(iconDir,'NukeIconWhite.svg'),missile('#e5edf2'));
fs.writeFileSync(path.join(iconDir,'NukeIconRed.svg'),missile('#f28a57'));
const fxPath=path.join(root,'src/client/render/gl/render-settings.json');const fx=JSON.parse(fs.readFileSync(fxPath,'utf8'));Object.assign(fx.fx,{nukeRadiusAtom:24,nukeShockwaveDurationMs:850,nukeShockwaveRadiusFactor:1.2,debrisDensity:0.35});fs.writeFileSync(fxPath,JSON.stringify(fx,null,2));
console.log('MAJD nameplate and conventional missile visual repairs applied');
