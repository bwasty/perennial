import{S as i}from"./three.module-DyjdVdnj.js";import{au as l}from"./three.core-IA1tzgGK.js";function g(o){const t=o.has("toe")?+o.get("toe"):.5,e=o.has("lift")?+o.get("lift"):1;return{toe:t,knee:.03,liftRGB:[.0011,.0015,.0024].map(n=>n*e)}}function f(o,t){const e={toe:t.has("toe")?+t.get("toe"):.5,lift:t.has("lift")?+t.get("lift"):1},n=.03,c=[.0011,.0015,.0024];i.tonemapping_pars_fragment=i.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }",`
vec3 CustomToneMapping( vec3 color ) {
  vec3 x = color * toneMappingExposure / 0.6;
  vec3 c = ACESFilmicToneMapping( color );
  c += ${e.toe.toFixed(4)} * x / ( 1.0 + x / ${n.toFixed(4)} );
  c += vec3( ${c.map(p=>(p*e.lift).toFixed(5)).join(", ")} ) * ( 1.0 - c );
  return c;
}`),o.toneMapping=l,o.toneMappingExposure=.5}export{g as T,f as i};
