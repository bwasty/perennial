import{b as J,C as Q,n as X}from"./three.core-IA1tzgGK.js";const V={scale:.78,tracking:.06},H=`.,;:’”'"-–—)!?`,Y=`‘“„'"(`;function se(s,d,m){const l=d.size,F=(d.leading??1.25)*l,u=d.measure??1/0,x=d.align??"left",U=d.hang??x!=="center",y=d.tracking??0,p=m.glyphs,g=[];let h=!1,L=!1,M=!1;for(let e=0;e<s.length;e++){const t=s[e];if(t==="\\"&&e+1<s.length){g.push({c:s[++e],italic:h,sc:L,link:M});continue}if(t==="*"){h=!h;continue}if(t==="^"){L=!L;continue}if(t==="["||t==="]"){M=t==="[";continue}g.push({c:t,italic:h,sc:L,link:M})}const A=[],_=[];let i=null;const R=()=>{i&&(A.push(i),i=null)};for(let e=0;e<g.length;e++){const t=g[e];if(t.c===`
`){R();const n=g[e+1]?.c===`
`;if(n)for(;g[e+1]?.c===`
`;)e++;A.push({type:"break",para:n});continue}const f=m.faces[t.italic?"italic":"regular"];if(t.c===" "||t.c==="	"){R(),A.push({type:"space",width:p[f.chars[" "]][0]*l});continue}i||(i={type:"word",glyphs:[],width:0,word:_.length,text:""},_.push(""));const E=t.sc?V.scale:1,q=(y+(t.sc?V.tracking:0))*l;let o=t.sc?t.c.toUpperCase():t.c,b=1,v;if(!q)for(let n=3;n>=2;n--){const G=g.slice(e,e+n);if(G.length<n||G.some(a=>a.italic!==t.italic||a.sc!==t.sc||a.link!==t.link))continue;const w=G.map(a=>a.c).join("");if(f.ligatures[w]!==void 0){v=f.ligatures[w],b=n,o=w;break}}v===void 0&&(v=f.chars[o]??f.chars["?"]);const r=i.glyphs.at(-1);if(r&&r.face===f){const n=f.kerning[r.c.at(-1)+o[0]];n&&(i.width+=n*l*E)}const C=l*E;i.glyphs.push({gi:v,c:o,face:f,x:i.width,scale:C,word:i.word,link:t.link}),i.width+=p[v][0]*C+q,i.text+=o,_[i.word]=i.text,e+=b-1}R();for(const e of A)if(e.type==="word"){delete e.text;for(const t of e.glyphs)delete t.face}const B=[];let c={items:[],width:0,para:!1},k=0;const S=(e,t)=>{c.para=e,c.forced=t,B.push(c),c={items:[],width:0},k=0};for(const e of A){if(e.type==="break"){S(e.para,!0);continue}if(e.type==="space"){c.items.length&&(k+=e.width);continue}const t=U?O(e.glyphs.at(-1),p,H):0;c.items.length&&c.width+k+e.width-t>u&&S(!1,!1),c.items.length&&c.items.push({type:"space",width:k}),c.width+=(c.items.length?k:0)+e.width,c.items.push(e),k=0}(c.items.length||!B.length)&&S(!1,!0);const z=[],P=[],W=m.metrics.ascender*l;let T=-W,N=0,j=0;for(let e=0;e<B.length;e++){const t=B[e],f=t.items.filter(a=>a.type==="word"),E=f[0]?.glyphs[0],q=f.at(-1)?.glyphs.at(-1),o=U&&E?O(E,p,Y):0,b=U&&q?O(q,p,H):0,v=t.width-o-b;let r=0,C=0;const n=Number.isFinite(u)?u-v:0;x==="center"?r=(Number.isFinite(u)?n/2:-v/2)-o:x==="right"?r=(Number.isFinite(u)?n:-v)-o:r=-o;const G=t.items.filter(a=>a.type==="space").length;x==="justify"&&!t.forced&&G&&n>0&&(C=n/G);const w=r;for(const a of t.items){if(a.type==="space"){r+=a.width+C;continue}for(const D of a.glyphs)z.push({gi:D.gi,x:r+D.x,y:T,scale:D.scale,word:D.word,line:e,link:D.link});r+=a.width,j++}P.push({y:T,x:w+o,width:r-w-o-b}),N=Math.max(N,r-w-o-b),T-=F*(t.para?1+(d.paragraph??.6):1)}const I=-(P.length?P.at(-1).y:-W)-m.metrics.descender*l,K=Number.isFinite(u)&&x!=="left"?u:N;return{glyphs:z,lines:P,words:_,width:K,height:I,size:l,count:j}}function O(s,d,m){if(!s||s.c.length!==1||!m.includes(s.c))return 0;const l=d[s.gi][0]*s.scale;return"-–—".includes(s.c)?l*.5:l}const Z={ink:{color:3814188,roughness:.9,metalness:0,relief:0,cavity:0,slope:0},incised:{color:13221032,roughness:.9,metalness:0,relief:-1,cavity:.72,slope:1.2},gilded:{color:16762711,roughness:.5,metalness:1,relief:-1,cavity:.6,slope:.5}},$=3103894;function ne({atlas:s,preset:d="ink",thicken:m=0,bevel:l=.06,superBelow:F=2.5,sharpen:u=1,link:x=$,...U}={}){const y={...Z[d],...U},p=new J({color:y.color,roughness:y.roughness,metalness:y.metalness,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),g=p.userData.uniforms={sdfAtlas:{value:s.texture},atlasPx:{value:new X(s.width,s.height)},pxRange:{value:s.distanceRange},emPx:{value:s.size},thicken:{value:m},superBelow:{value:F},sharpen:{value:u},relief:{value:y.relief},bevelEm:{value:l},slope:{value:y.slope},cavity:{value:y.cavity},linkColor:{value:new Q(x)}};return p.userData.look="sdf-text",p.onBeforeCompile=h=>{Object.assign(h.uniforms,g),h.vertexShader=h.vertexShader.replace("#include <common>",`#include <common>
        attribute vec2 glyphUv; attribute float glyphEm; attribute float glyphLink;
        varying vec2 vGlyphUv; varying float vGlyphEm; varying float vGlyphLink;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vGlyphUv = glyphUv; vGlyphEm = glyphEm; vGlyphLink = glyphLink;`),h.fragmentShader=h.fragmentShader.replace("#include <common>",`#include <common>
        uniform sampler2D sdfAtlas; uniform vec2 atlasPx; uniform float pxRange, emPx, thicken, relief, bevelEm, slope, cavity, superBelow, sharpen; uniform vec3 linkColor;
        varying vec2 vGlyphUv; varying float vGlyphEm; varying float vGlyphLink;
        float sdfMedian(vec3 c) { return max(min(c.r, c.g), min(max(c.r, c.g), c.b)); }
        // tilt the normal by a slope given in glyph space (x along u, y along v); the tangent frame comes
        // from derivatives of position and glyph UV, which are linear on a flat quad, so it holds still
        vec3 sdfTilt(vec3 pos, vec3 n, vec2 uv, vec2 grad) {
          vec3 q0 = dFdx(pos), q1 = dFdy(pos); vec2 st0 = dFdx(uv), st1 = dFdy(uv);
          vec3 q1p = cross(q1, n), q0p = cross(n, q0);
          vec3 T = q1p * st0.x + q0p * st1.x, B = q1p * st0.y + q0p * st1.y;
          float det = max(dot(T, T), dot(B, B));
          float k = det == 0.0 ? 0.0 : inversesqrt(det);
          return normalize(n - (grad.x * T + grad.y * B) * k);
        }`).replace("#include <alphamap_fragment>",`#include <alphamap_fragment>
        vec2 dx = dFdx(vGlyphUv), dy = dFdy(vGlyphUv);
        // screen pixels per field unit (msdf-atlas-gen's screenPxRange); ≥ 1 keeps the edge from going soft
        float spr = max(0.5 * dot(pxRange / atlasPx, 1.0 / max(abs(dx) + abs(dy), vec2(1e-6))), 1.0) * sharpen;
        vec4 s0 = texture2D(sdfAtlas, vGlyphUv);
        float cov = clamp(spr * (sdfMedian(s0.rgb) - 0.5) + 0.5 + thicken, 0.0, 1.0);
        if (spr < superBelow) {   // minified: average a rotated 2×2 grid inside the pixel
          float c4 = 0.0;
          c4 += clamp(spr * (sdfMedian(texture2D(sdfAtlas, vGlyphUv + dx * 0.125 + dy * 0.375).rgb) - 0.5) + 0.5 + thicken, 0.0, 1.0);
          c4 += clamp(spr * (sdfMedian(texture2D(sdfAtlas, vGlyphUv - dx * 0.375 + dy * 0.125).rgb) - 0.5) + 0.5 + thicken, 0.0, 1.0);
          c4 += clamp(spr * (sdfMedian(texture2D(sdfAtlas, vGlyphUv - dx * 0.125 - dy * 0.375).rgb) - 0.5) + 0.5 + thicken, 0.0, 1.0);
          c4 += clamp(spr * (sdfMedian(texture2D(sdfAtlas, vGlyphUv + dx * 0.375 - dy * 0.125).rgb) - 0.5) + 0.5 + thicken, 0.0, 1.0);
          cov = mix(cov, c4 * 0.25, smoothstep(superBelow, superBelow - 1.0, spr));
        }
        if (cov < 0.004) discard;
        diffuseColor.a *= cov;
        diffuseColor.rgb = mix(diffuseColor.rgb, linkColor, vGlyphLink);
        // true distance inside the letter, in ems, then metres → height of the relief
        float dEm = (s0.a - 0.5) * pxRange / emPx;
        float depth01 = clamp(dEm / bevelEm, 0.0, 1.0);
        diffuseColor.rgb *= 1.0 - cavity * depth01;
        // the wall's slope: the true distance's gradient by central differences over one texel. A unit
        // gradient changes alpha by 2 / pxRange over two texels; less (towards 0) on the cut's ridge line.
        vec2 sdfGrad = vec2(0.0);
        if (relief != 0.0) {
          vec2 tx = vec2(1.0 / atlasPx.x, 0.0), ty = vec2(0.0, 1.0 / atlasPx.y);
          vec2 g = vec2(texture2D(sdfAtlas, vGlyphUv + tx).a - texture2D(sdfAtlas, vGlyphUv - tx).a,
                        texture2D(sdfAtlas, vGlyphUv + ty).a - texture2D(sdfAtlas, vGlyphUv - ty).a) * pxRange * 0.5;
          float band = 1.0 - smoothstep(0.8, 1.0, depth01);   // the floor of a wide stroke is flat
          sdfGrad = relief * slope * band * g / max(1.0, length(g));
        }`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        if (relief != 0.0) normal = sdfTilt(-vViewPosition, normal, vGlyphUv, sdfGrad);`)},p}export{$ as L,se as l,ne as s};
