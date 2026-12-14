import fs from 'node:fs';
import path from 'node:path';
const root=process.argv[2];
if(!root) throw Error('Engine directory required');
const p=path.join(root,'src/client/render/gl/render-settings.json');
const config=JSON.parse(fs.readFileSync(p,'utf8'));
Object.assign(config.terrain,{backgroundColor:'#172630',oceanColor:'#28546c',sandColor:'#c4ac77',plainsColor:'#788b54',highlandColor:'#a18a65',mountainColor:'#b6afa4'});
config.mapOverlay.territoryAlpha=0.46;
fs.writeFileSync(p,JSON.stringify(config,null,2)+'\n');
const shader=path.join(root,'src/client/render/gl/shaders/terrain/terrain.frag.glsl');
fs.writeFileSync(shader,`#version 300 es
precision highp float;
uniform sampler2D uTerrain;
in vec2 vUV;
out vec4 fragColor;
void main() {
  vec4 base=texture(uTerrain,vUV);
  vec2 cell=floor(vUV*vec2(textureSize(uTerrain,0)));
  float noise=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  float grain=(floor(noise*4.0)-1.5)*0.018;
  fragColor=vec4(clamp(base.rgb+grain,0.0,1.0),base.a);
}
`);
const html=path.join(root,'index.html');
let s=fs.readFileSync(html,'utf8');
s=s.replace('<title data-i18n="main.title">OpenFront (ALPHA)</title>','<title>MAJD | مجد — OpenFront engine development</title>');
fs.writeFileSync(html,s);
console.log('MAJD palette and pixel shader applied; original input and simulation unchanged.');
