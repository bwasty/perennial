import{S as ms,f as oe,v as kt,u as se,a as at,b as rt,m as Gt,t as Ss,s as Ot,M as ka,c as qt,d as Bt,e as vs,g as ia,i as gs,h as Ta,j as Aa,k as ra,l as na,n as Va,o as Sa,F as ja,T as vt,p as Ma,q as Lt,r as oa,I as Rs,w as qa,x as Ba,N as Dt,D as Es,y as Fs,z as Pa}from"./three.webgpu-CYRThjr8.js";import{G as xs,V as H,M as Ye,Q as $s,k as la,y as Tt,H as js,l as bs,a as Ht,n as Re,J as Nt,C as it,B as ys,aN as Jt,z as Pt,x as ca,O as Ca,r as da,A as Is,a7 as ua,aM as Ra,Y as At,aO as ha,aa as fa,D as Wt,i as zs,aJ as Ea,a0 as Fa,_ as $a,m as Ia,e as _a}from"./three.core-IA1tzgGK.js";var pa=`
struct Params {
  boxSize: vec3f, h: f32,
  gravity: vec3f, dt: f32,
  mouse: vec3f, mouseRadius: f32,
  mouseVel: vec3f, mouseStrength: f32,
  gridDim: vec3u, numParticles: u32,
  rho0: f32, eps: f32, scorrK: f32, xsph: f32,
  poly6: f32, spikyGrad: f32, wDeltaQ: f32, margin: f32,
  numCells: u32, vmax: f32, maxDp: f32, cell: f32,
  omega: f32, vort: f32, pumpTop: f32, pad3: f32,
  obstacle: vec4f, // sphere centre, radius (0 = none)
  pump: vec4f, // x, z, radius, upward speed (0 = off)
  // three.js library: colliders that follow scene objects (tank space). Per collider three vec4:
  // a = centre, kind (1 sphere, 2 box); b = radius or half extents; c = rotation quaternion (box)
  numColliders: vec4u,
  colliders: array<vec4f, 48>,
}
@group(0) @binding(0) var<uniform> params: Params;

fn cellCoord(p: vec3f) -> vec3i {
  return clamp(vec3i(floor(p / params.cell)), vec3i(0), vec3i(params.gridDim) - vec3i(1));
}
fn cellIndex(c: vec3i) -> u32 {
  return u32(c.x) + params.gridDim.x * (u32(c.y) + params.gridDim.y * u32(c.z));
}
// poly6 kernel, taking r^2
fn Wpoly6(r2: f32) -> f32 {
  let x = params.h * params.h - r2;
  return params.poly6 * x * x * x;
}
fn hash(x: u32) -> u32 {
  var v = x * 747796405u + 2891336453u;
  v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u;
  return (v >> 22u) ^ v;
}
fn hash3(x: u32) -> vec3f {
  let a = hash(x); let b = hash(a); let c = hash(b);
  return vec3f(f32(a), f32(b), f32(c)) / 4294967295.0 * 2.0 - 1.0;
}
// spiky kernel gradient, taking rv = pi - pj and r = |rv|. Coincident particles (e.g. two that
// were both projected onto the same wall corner) get an antisymmetric pseudo-random direction:
// with a zero gradient they could never separate again, and piles of them grow without bound.
fn gradSpiky(rv: vec3f, r: f32, i: u32, j: u32) -> vec3f {
  let x = params.h - r;
  if (r < 1e-5 * params.h) {
    let u = normalize(hash3(hash(min(i, j)) ^ max(i, j)) + vec3f(1e-3));
    return (-params.spikyGrad * params.h * params.h) * select(-u, u, i < j);
  }
  return (-params.spikyGrad * x * x / r) * rv;
}
// Keep particles inside the tank. The per-particle jitter (up to a quarter spacing) stops
// particles pushed into a wall or corner from landing on exactly the same point.
fn clampBox(p: vec3f, i: u32) -> vec3f {
  let m = vec3f(params.margin) + (hash3(i ^ 0x9e3779b9u) * 0.5 + 0.5) * (0.5 * params.margin);
  var q = clamp(p, m, params.boxSize - m);
  // static sphere obstacle: project out to its surface plus the margin
  let r = params.obstacle.w;
  if (r > 0.0) {
    let o = q - params.obstacle.xyz;
    let l = length(o);
    let rr = r + m.x;
    if (l < rr) { q = params.obstacle.xyz + select(vec3f(0.0, 1.0, 0.0), o / l, l > 1e-6) * rr; }
  }
  for (var k = 0u; k < params.numColliders.x; k++) { q = collide(q, k, m.x); }
  return q;
}
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
// project p out of collider k (plus the wall margin)
fn collide(p: vec3f, k: u32, m: f32) -> vec3f {
  let a = params.colliders[3u * k]; let b = params.colliders[3u * k + 1u]; let rq = params.colliders[3u * k + 2u];
  if (a.w == 1.0) {
    let o = p - a.xyz; let l = length(o); let rr = b.x + m;
    if (l < rr) { return a.xyz + select(vec3f(0.0, 1.0, 0.0), o / l, l > 1e-6) * rr; }
    return p;
  }
  // box: in its frame, push out through the face of least penetration
  let ql = qrot(vec4f(-rq.xyz, rq.w), p - a.xyz);
  let he = b.xyz + vec3f(m);
  let pen = he - abs(ql);
  if (any(pen <= vec3f(0.0))) { return p; }
  var o = ql;
  if (pen.x <= pen.y && pen.x <= pen.z) { o.x = select(-he.x, he.x, ql.x >= 0.0); }
  else if (pen.y <= pen.z) { o.y = select(-he.y, he.y, ql.y >= 0.0); }
  else { o.z = select(-he.z, he.z, ql.z >= 0.0); }
  return a.xyz + qrot(rq, o);
}
`,Ga={pos:"array<vec4f>",vel:"array<vec4f>",pred:"array<vec4f>",posS:"array<vec4f>",velS:"array<vec4f>",predS:"array<vec4f>",predL:"array<vec4f>",foam:"array<f32>",foamS:"array<f32>",cellRank:"array<vec2u>",cellStart:"array<u32>",cellCount:"array<u32>",blockSum:"array<u32>",blockOff:"array<u32>",aniso:"array<vec4f>"},xt=(s,e)=>`
  {
    let ci = cellCoord(${s});
    let rc = i32(round(params.h / params.cell));
    let x0 = max(ci.x - rc, 0);
    let x1 = min(ci.x + rc, i32(params.gridDim.x) - 1);
    for (var dz = -rc; dz <= rc; dz++) {
    for (var dy = -rc; dy <= rc; dy++) {
      let cy = ci.y + dy;
      let cz = ci.z + dz;
      if (cy < 0 || cz < 0 || cy >= i32(params.gridDim.y) || cz >= i32(params.gridDim.z)) { continue; }
      let first = cellIndex(vec3i(x0, cy, cz));
      let last = cellIndex(vec3i(x1, cy, cz));
      let start = cellStart[first];
      let end = cellStart[last] + cellCount[last];
      for (var j = start; j < end; j++) {
        ${e}
      }
    }}
  }`,Vt={predict:{bindings:["pos:r","vel:rw","pred:rw"],limit:"p",body:`
    let x = pos[i].xyz;
    var v = vel[i].xyz + params.gravity * params.dt;
    if (params.mouseStrength > 0.0) {
      let d = distance(x, params.mouse);
      if (d < params.mouseRadius) {
        let w = 1.0 - d / params.mouseRadius;
        v = mix(v, params.mouseVel, clamp(w * w * params.mouseStrength, 0.0, 1.0));
      }
    }
    // fountain pump: a nozzle in the floor drives the water in it upwards
    if (params.pump.w > 0.0 && x.y < params.pumpTop && distance(x.xz, params.pump.xy) < params.pump.z) {
      v = vec3f(v.x * 0.8, max(v.y, params.pump.w), v.z * 0.8);
    }
    let s = length(v);
    if (s > params.vmax) { v *= params.vmax / s; }
    vel[i] = vec4f(v, vel[i].w); // w: |vorticity| of the last substep
    pred[i] = vec4f(clampBox(x + v * params.dt, i), 0.0);`},clear:{bindings:["cellCount:atomic"],limit:"c",body:"atomicStore(&cellCount[i], 0u);"},count:{bindings:["pred:r","cellRank:rw","cellCount:atomic"],limit:"p",body:`
    let c = cellIndex(cellCoord(pred[i].xyz));
    cellRank[i] = vec2u(c, atomicAdd(&cellCount[c], 1u));`},scatter:{bindings:["pos:r","vel:r","pred:r","cellRank:r","cellStart:r","posS:rw","velS:rw","predS:rw"],limit:"p",body:`
    let cr = cellRank[i];
    let j = cellStart[cr.x] + cr.y;
    posS[j] = pos[i];
    velS[j] = vel[i];
    predS[j] = pred[i];`},scatterFoam:{bindings:["foam:r","cellRank:r","cellStart:r","foamS:rw"],limit:"p",body:`
    let cr = cellRank[i];
    foamS[cellStart[cr.x] + cr.y] = foam[i];`},lambda:{bindings:["predS:r","cellStart:r","cellCount:r","predL:rw"],limit:"p",body:`
    let pi = predS[i].xyz;
    let h2 = params.h * params.h;
    var rho = 0.0;
    var gsum = vec3f(0.0);
    var gsq = 0.0;
    ${xt("pi",`
        let rv = pi - predS[j].xyz;
        let r2 = dot(rv, rv);
        if (r2 < h2) {
          rho += Wpoly6(r2);
          if (j != i) {
            let g = gradSpiky(rv, sqrt(r2), i, j) / params.rho0;
            gsum += g;
            gsq += dot(g, g);
          }
        }`)}
    let C = max(rho / params.rho0 - 1.0, 0.0);
    predL[i] = vec4f(pi, -C / (gsq + dot(gsum, gsum) + params.eps));`},delta:{bindings:["predL:r","cellStart:r","cellCount:r","predS:rw"],limit:"p",body:`
    let own = predL[i];
    let pi = own.xyz;
    let li = own.w;
    let h2 = params.h * params.h;
    var d = vec3f(0.0);
    ${xt("pi",`
        if (j != i) {
          let pj = predL[j];
          let rv = pi - pj.xyz;
          let r2 = dot(rv, rv);
          if (r2 < h2) {
            let w = Wpoly6(r2) / params.wDeltaQ;
            let w2 = w * w;
            let scorr = -params.scorrK * w2 * w2;
            d += (li + pj.w + scorr) * gradSpiky(rv, sqrt(r2), i, j);
          }
        }`)}
    // Limit each correction: one huge step (a deep collision, a dense clump) otherwise launches
    // particles across the tank.
    d *= params.omega / params.rho0; // ω > 1: over-relaxation (converges faster per iteration)
    let l = length(d);
    if (l > params.maxDp) { d *= params.maxDp / l; }
    predS[i] = vec4f(clampBox(pi + d, i), 0.0);`},velUpdate:{bindings:["posS:r","predS:r","velS:rw"],limit:"p",body:`
    velS[i] = vec4f((predS[i].xyz - posS[i].xyz) / params.dt, velS[i].w);`},final:{bindings:["predS:r","velS:r","cellStart:r","cellCount:r","foamS:r","pos:rw","vel:rw","foam:rw"],limit:"p",body:`
    // Also vorticity confinement (Fedkiw et al. 2001, as in Macklin & Müller 2013) in the same
    // neighbour loop: the curl w_i from the current velocities, and the gradient of |w| from the
    // previous substep's |curl| (carried through the sort in vel.w), so no extra pass is needed.
    let pi = predS[i].xyz;
    let vi = velS[i].xyz;
    let h2 = params.h * params.h;
    let wPrev = velS[i].w;
    var acc = vec3f(0.0);
    var w = vec3f(0.0);
    var eta = vec3f(0.0);
    var rho = Wpoly6(0.0);
    // only fast particles can make foam (the kinetic-energy gate below): the rest skip the sum
    let foamy = 0.5 * dot(vi, vi) > FOAM_KE.x || FOAM_DEBUG == 1;
    var trapped = 0.0; // Ihmsen et al. 2012: trapped-air potential, sum of |v_ij| (1 - v̂_ij·x̂_ij) W
    ${xt("pi",`
        if (j != i) {
          let rv = pi - predS[j].xyz;
          let r2 = dot(rv, rv);
          if (r2 < h2) {
            let vij = velS[j].xyz - vi;
            let wp = Wpoly6(r2);
            acc += vij * wp;
            rho += wp;
            let vl = length(vij);
            if (foamy && vl > 1e-6) {
              let r = sqrt(r2);
              trapped += vl * (1.0 - dot(-vij / vl, rv / max(r, 1e-6))) * (1.0 - r / params.h);
            }
            if (params.vort > 0.0) {
              let g = gradSpiky(rv, sqrt(r2), i, j);
              w += cross(g, vij);
              eta += (velS[j].w - wPrev) * g;
            }
          }
        }`)}
    w /= params.rho0;
    var v = vi + params.xsph * acc / params.rho0;
    if (params.vort > 0.0) {
      let el = length(eta);
      if (el > 1e-9) { v += params.dt * params.vort * cross(eta / el, w); }
    }
    let s = length(v);
    if (s > params.vmax) { v *= params.vmax / s; }
    vel[i] = vec4f(v, length(w));
    // foam (whitecaps): generated where air is trapped (fast water moving against its neighbours)
    // and the water itself is fast, then decays (Ihmsen et al. 2012, simplified: one scalar per
    // particle instead of separate diffuse particles)
    let ek = 0.5 * dot(v, v);
    let src = clamp((trapped - FOAM_TA.x) / (FOAM_TA.y - FOAM_TA.x), 0.0, 1.0)
            * clamp((ek - FOAM_KE.x) / (FOAM_KE.y - FOAM_KE.x), 0.0, 1.0);
    foam[i] = clamp(foamS[i] * exp(-params.dt / FOAM_LIFE) + params.dt * FOAM_RATE * src, 0.0, 1.0);
    if (FOAM_DEBUG == 1) { foam[i] = trapped; } else if (FOAM_DEBUG == 2) { foam[i] = ek; }
    pos[i] = vec4f(pi, rho / params.rho0); // w: density ratio (renderer: isolated particles = spray)`},aniso:{bindings:["pos:r","cellStart:r","cellCount:r","aniso:rw"],limit:"p",body:`
    let xi = pos[i].xyz;
    let r = params.h;
    var sw = 0.0; var sx = vec3f(0.0); var cnt = 0u;
    ${xt("xi",`
        let d = distance(pos[j].xyz, xi);
        if (d < r) { let q = d / r; let w = 1.0 - q * q * q; sw += w; sx += w * pos[j].xyz; cnt++; }`)}
    let xw = sx / sw;
    var C = mat3x3f(vec3f(0.0), vec3f(0.0), vec3f(0.0));
    ${xt("xi",`
        let d = distance(pos[j].xyz, xi);
        if (d < r) { let q = d / r; let w = 1.0 - q * q * q; let e = pos[j].xyz - xw; C += mat3x3f(e * (w * e.x), e * (w * e.y), e * (w * e.z)); }`)}
    C = C * (1.0 / sw);
    // cyclic Jacobi: A' = Rᵀ A R zeroes A[p][q] for tan 2θ = 2 a_pq / (a_qq − a_pp)
    var A = C;
    var V = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0));
    for (var sweep = 0; sweep < 6; sweep++) {
      for (var k = 0; k < 3; k++) {
        let p = select(select(1, 0, k < 2), 0, k == 0); // pairs (0,1) (0,2) (1,2)
        let qq = select(2, 1, k == 0);
        let apq = A[qq][p];
        if (abs(apq) < 1e-14) { continue; }
        let th = 0.5 * atan2(2.0 * apq, A[qq][qq] - A[p][p]);
        let c = cos(th); let s = sin(th);
        var R = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0));
        R[p][p] = c; R[qq][qq] = c; R[qq][p] = s; R[p][qq] = -s;
        A = transpose(R) * A * R;
        V = V * R;
      }
    }
    var G = mat3x3f(vec3f(2.0, 0.0, 0.0), vec3f(0.0, 2.0, 0.0), vec3f(0.0, 0.0, 2.0));
    var Gi = mat3x3f(vec3f(0.5, 0.0, 0.0), vec3f(0.0, 0.5, 0.0), vec3f(0.0, 0.0, 0.5));
    var detG = 8.0;
    if (cnt > 25u) {
      let ev = max(vec3f(A[0][0], A[1][1], A[2][2]), vec3f(1e-12));
      let s1 = max(max(ev.x, ev.y), ev.z);
      let sg = max(ev, vec3f(s1 / 4.0));
      let sn = sg / pow(sg.x * sg.y * sg.z, 1.0 / 3.0);
      let D = mat3x3f(vec3f(1.0 / sn.x, 0.0, 0.0), vec3f(0.0, 1.0 / sn.y, 0.0), vec3f(0.0, 0.0, 1.0 / sn.z));
      let Di = mat3x3f(vec3f(sn.x, 0.0, 0.0), vec3f(0.0, sn.y, 0.0), vec3f(0.0, 0.0, sn.z));
      G = V * D * transpose(V);
      Gi = V * Di * transpose(V);
      detG = 1.0;
    }
    let ext = vec3f(length(vec3f(Gi[0].x, Gi[1].x, Gi[2].x)), length(vec3f(Gi[0].y, Gi[1].y, Gi[2].y)), length(vec3f(Gi[0].z, Gi[1].z, Gi[2].z)));
    aniso[4u * i] = vec4f(0.1 * xi + 0.9 * xw, detG);
    aniso[4u * i + 1u] = vec4f(G[0].x, G[1].x, G[2].x, ext.x);
    aniso[4u * i + 2u] = vec4f(G[0].y, G[1].y, G[2].y, ext.y);
    aniso[4u * i + 3u] = vec4f(G[0].z, G[1].z, G[2].z, ext.z);`}};Vt.copyPred={bindings:["pos:r","pred:rw"],limit:"p",body:"pred[i] = pos[i];"};Vt.anisoS={...Vt.aniso,bindings:["pos:r","posS:r","cellStart:r","cellCount:r","aniso:rw"],body:Vt.aniso.body.replaceAll("pos[j]","posS[j]")};function ma(s,e){const[a,t]=s.split(":"),i=t==="atomic"?"array<atomic<u32>>":Ga[a];return`@group(0) @binding(${e}) var<storage, ${t==="r"?"read":"read_write"}> ${a}: ${i};`}var te={ta:[10,25],ke:[1,4],rate:8,life:2,debug:0};function Oa(s){const e=s.bindings.map((t,i)=>ma(t,i+1)).join(`
`),a=s.limit==="p"?"params.numParticles":"params.numCells";return`${pa}
const FOAM_TA = vec2f(${te.ta[0].toFixed(4)}, ${te.ta[1].toFixed(4)});
const FOAM_KE = vec2f(${te.ke[0].toFixed(4)}, ${te.ke[1].toFixed(4)});
const FOAM_RATE = ${te.rate.toFixed(4)};
const FOAM_LIFE = ${te.life.toFixed(4)};
const FOAM_DEBUG = ${te.debug|0}; // 1: foam = trapped-air potential, 2: kinetic energy (calibration)
${e}
@compute @workgroup_size(128)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= ${a}) { return; }
  ${s.body}
}`}var Xe=1024,Ms=s=>`${pa}
${s.map((e,a)=>ma(e,a+1)).join(`
`)}
var<workgroup> part: array<u32, 256>;`,va=`
  for (var off = 1u; off < 256u; off = off << 1u) {
    var v = 0u;
    if (t >= off) { v = part[t - off]; }
    workgroupBarrier();
    part[t] += v;
    workgroupBarrier();
  }`,nt=[{name:"scanReduce",bindings:["cellCount:r","blockSum:rw"],limit:"b",source:""},{name:"scanBlocks",bindings:["blockSum:r","blockOff:rw"],limit:"one",source:""},{name:"scanApply",bindings:["cellCount:r","blockOff:r","cellStart:rw"],limit:"b",source:""}];nt[0].source=`${Ms(nt[0].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_index) t: u32) {
  let base = wg.x * ${Xe}u + t * 4u;
  var s = 0u;
  for (var k = 0u; k < 4u; k++) { if (base + k < params.numCells) { s += cellCount[base + k]; } }
  part[t] = s;
  workgroupBarrier();
  for (var off = 128u; off > 0u; off = off >> 1u) {
    if (t < off) { part[t] += part[t + off]; }
    workgroupBarrier();
  }
  if (t == 0u) { blockSum[wg.x] = part[0]; }
}`;nt[1].source=`${Ms(nt[1].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) t: u32) {
  let n = (params.numCells + 1023u) / ${Xe}u;
  let chunk = (n + 255u) / 256u;
  let b = t * chunk;
  let e = min(b + chunk, n);
  var s = 0u;
  for (var k = b; k < e; k++) { s += blockSum[k]; }
  part[t] = s;
  workgroupBarrier();${va}
  var acc = 0u;
  if (t > 0u) { acc = part[t - 1u]; }
  for (var k = b; k < e; k++) {
    blockOff[k] = acc;
    acc += blockSum[k];
  }
}`;nt[2].source=`${Ms(nt[2].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_index) t: u32) {
  let base = wg.x * ${Xe}u + t * 4u;
  var c: array<u32, 4>;
  var s = 0u;
  for (var k = 0u; k < 4u; k++) {
    c[k] = select(0u, cellCount[base + k], base + k < params.numCells);
    s += c[k];
  }
  part[t] = s;
  workgroupBarrier();${va}
  var acc = blockOff[wg.x];
  if (t > 0u) { acc += part[t - 1u]; }
  for (var k = 0u; k < 4u; k++) {
    if (base + k < params.numCells) { cellStart[base + k] = acc; }
    acc += c[k];
  }
}`;var _s=960,La=class{device;n;d;h;rho0;gridDim;numCells;cell;box;buffers={};substeps;iterations;epsRel=.1;scorrRel=.02;xsph=.05;omega=1;vorticity=.4;gravity=[0,-9.81,0];obstacle=[0,0,0,0];pump=[0,0,0,0];pumpTop=.15;colliders=[];params;hasWgsl;upload;paramData=new ArrayBuffer(_s);f32=new Float32Array(this.paramData);u32=new Uint32Array(this.paramData);passes={};initial;denom;constructor(s,e){this.device=s;const{box:a,block:t}=e;this.box=a,this.substeps=e.substeps,this.iterations=e.iterations;const i=e.blocks??[{o:[0,0,0],s:t}],r=i.reduce((o,d)=>o+d.s[0]*d.s[1]*d.s[2],0),n=e.fillMask,v=(o,d)=>{let z=0;for(const w of i){const[T,S,q]=w.s.map(j=>Math.max(1,Math.floor(j/o)));for(let j=0;j<q;j++)for(let B=0;B<S;B++)for(let M=0;M<T;M++){const C=w.o[0]+(M+.5)*o,E=w.o[1]+(B+.5)*o,$=w.o[2]+(j+.5)*o;n&&!n(C,E,$)||(z++,d?.(C,E,$))}}return z};let f=Math.cbrt(r/e.targetCount),u=0;if(n){for(let z=0;z<4;z++){const w=v(f);if(!w)break;f*=Math.cbrt(w/e.targetCount)}let o=0,d=1/0;for(let z=-80;z<=80;z++){const w=f*(1+z*.0025),T=v(w);T>=e.targetCount&&T<d&&(d=T,o=w)}o&&(f=o,u=d-e.targetCount)}let x=[];if(v(f,(o,d,z)=>{x.push(o,d,z)}),u){let o=-1/0;for(let z=1;z<x.length;z+=3)o=Math.max(o,x[z]);const d=[];for(let z=0;z<x.length;z+=3)x[z+1]>o-.5*f&&d.push(z);if(d.length>u){const z=new Set;d.forEach((T,S)=>{Math.floor((S+1)*u/d.length)>Math.floor(S*u/d.length)&&z.add(T)});const w=[];for(let T=0;T<x.length;T+=3)z.has(T)||w.push(x[T],x[T+1],x[T+2]);x=w}}if(this.n=x.length/3,!this.n)throw new Error("particle-fluids: the initial water is empty (blocks / fillMask)");this.d=f,this.h=2*f,this.cell=this.h/(e.cellDiv??1),this.gridDim=a.map(o=>Math.ceil(o/this.cell)),this.numCells=this.gridDim[0]*this.gridDim[1]*this.gridDim[2];const A=new Float32Array(this.n*4);let y=0,V=12345;const c=()=>((V=V*1664525+1013904223>>>0)/4294967296-.5)*.02*f;for(let o=0;o<x.length;o+=3)A[y++]=x[o]+c(),A[y++]=x[o+1]+c(),A[y++]=x[o+2]+c(),A[y++]=0;this.initial=A;const{rho0:k,denom:b}=Da(f,this.h);this.rho0=k,this.denom=b;const p=this.n*16,l=(o,d)=>{if(e.alloc){this.buffers[o]=e.alloc(o,Math.max(16,d),o==="pos"?this.initial:void 0);return}this.buffers[o]=s.createBuffer({label:o,size:Math.max(16,d),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})};for(const o of["pos","vel","pred","posS","velS","predS","predL"])l(o,p);l("foam",this.n*4),l("foamS",this.n*4),l("aniso",this.n*64),l("cellRank",this.n*8),l("cellStart",this.numCells*4),l("cellCount",this.numCells*4);const h=Math.ceil(this.numCells/Xe);l("blockSum",h*4),l("blockOff",h*4),this.hasWgsl=e.wgsl!==!1,this.upload=e.upload,this.hasWgsl&&(this.params=s.createBuffer({label:"simParams",size:_s,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));const m=typeof location<"u"?new URLSearchParams(location.search):new URLSearchParams,g=(o,d)=>m.get(o)?.split(",").map(Number)??d;if(te.ta=g("fta",te.ta),te.ke=g("fke",te.ke),m.has("fr")&&(te.rate=Number(m.get("fr"))),m.has("fl")&&(te.life=Number(m.get("fl"))),m.has("fdbg")&&(te.debug=Number(m.get("fdbg"))),this.hasWgsl)for(const[o,d]of Object.entries(Vt))this.passes[o]=this.makePass(o,Oa(d),d.bindings,d.limit);if(this.hasWgsl)for(const o of nt)this.passes[o.name]=this.makePass(o.name,o.source,o.bindings,o.limit);this.reset(),this.writeParams([0,0,0],[0,0,0],0,1/60)}makePass(s,e,a,t){const i=this.device.createShaderModule({label:s,code:e}),r=this.device.createComputePipeline({label:s,layout:"auto",compute:{module:i,entryPoint:"main"}}),n=[{binding:0,resource:{buffer:this.params}}];return a.forEach((v,f)=>n.push({binding:f+1,resource:{buffer:this.buffers[v.split(":")[0]]}})),{pipeline:r,bindGroup:this.device.createBindGroup({label:s,layout:r.getBindGroupLayout(0),entries:n}),limit:t}}reset(){if(this.upload){this.upload("pos",this.initial),this.upload("vel",new Float32Array(this.n*4)),this.upload("foam",new Float32Array(this.n));return}this.device.queue.writeBuffer(this.buffers.pos,0,this.initial),this.device.queue.writeBuffer(this.buffers.vel,0,new Float32Array(this.n*4)),this.device.queue.writeBuffer(this.buffers.foam,0,new Float32Array(this.n))}writeParams(s,e,a,t){const i=this.f32,r=this.u32,n=this.h,v=t/this.substeps;i.set(this.box,0),i[3]=n,i.set(this.gravity,4),i[7]=v,i.set(s,8),i[11]=.25,i.set(e,12),i[15]=a,r.set(this.gridDim,16),r[19]=this.n,i[20]=this.rho0,i[21]=this.epsRel*this.denom,i[22]=this.scorrRel/this.denom,i[23]=this.xsph,i[24]=315/(64*Math.PI*n**9),i[25]=45/(Math.PI*n**6),i[26]=ga(.2*n,n),i[27]=.5*this.d,r[28]=this.numCells,i[29]=.5*n/v*4,i[30]=.5*this.d,i[31]=this.cell,i[32]=this.omega,i[33]=this.vorticity,i[34]=this.pumpTop,i.set(this.obstacle,36),i.set(this.pump,40);const f=Math.min(this.colliders.length,16);r[44]=f;for(let u=0;u<f;u++)i.set(this.colliders[u],48+12*u);this.params&&this.device.queue.writeBuffer(this.params,0,this.paramData)}schedule(){const s=[];for(let e=0;e<this.substeps;e++){s.push("predict","clear","count","scanReduce","scanBlocks","scanApply","scatter","scatterFoam");for(let a=0;a<this.iterations;a++)s.push("lambda","delta");s.push("velUpdate","final")}return s}dispatch(s,e){const a=this.passes[e],t=a.limit==="one"?1:a.limit==="b"?Math.ceil(this.numCells/Xe):Math.ceil((a.limit==="p"?this.n:this.numCells)/128);s.setPipeline(a.pipeline),s.setBindGroup(0,a.bindGroup),s.dispatchWorkgroups(t)}encodeAniso(s){if(this.posSorted){this.dispatch(s,"aniso");return}for(const e of["copyPred","clear","count","scanReduce","scanBlocks","scanApply","scatter","anisoS"])this.dispatch(s,e)}posSorted=!0;encode(s){for(const e of this.schedule())this.dispatch(s,e)}encodeProfiled(s,e){for(const a of this.schedule()){const t=s.beginComputePass({timestampWrites:e.slot("sim."+a)});this.dispatch(t,a),t.end()}}};function ga(s,e){const a=e*e-s*s;return a>0?315/(64*Math.PI*e**9)*a*a*a:0}function Da(s,e){const a=Math.ceil(e/s);let t=0;const i=[];for(let n=-a;n<=a;n++)for(let v=-a;v<=a;v++)for(let f=-a;f<=a;f++){const u=f*s,x=v*s,A=n*s,y=Math.hypot(u,x,A);if(!(y>=e)&&(t+=ga(y,e),y>0)){const V=-45/(Math.PI*e**6)*(e-y)**2/y;i.push([V*u,V*x,V*A])}}let r=0;for(const n of i)r+=(n[0]**2+n[1]**2+n[2]**2)/(t*t);return{rho0:t,denom:r}}var{Fn:de,If:O,Loop:Ie,atomicAdd:Na,atomicStore:Wa,clamp:He,floor:Gs,instanceIndex:_e,invocationLocalIndex:as,ivec3:lt,select:Ve,storage:Ua,uint:U,uniform:Ge,uvec2:Ya,vec4:De,workgroupArray:is,workgroupBarrier:ct,workgroupId:Ct,uniformArray:Xa,vec3:re,float:ue,int:Ne,length:Se,normalize:Ka,dot:We,cross:Rt,abs:Ha,exp:Ja,max:bt,min:Os,sqrt:Et,Continue:Qa}=vt,Ls={pos:["vec4",4,"f"],vel:["vec4",4,"f"],pred:["vec4",4,"f"],posS:["vec4",4,"f"],velS:["vec4",4,"f"],predS:["vec4",4,"f"],predL:["vec4",4,"f"],foam:["float",1,"f"],foamS:["float",1,"f"],aniso:["vec4",4,"f"],cellRank:["uvec2",2,"u"],cellStart:["uint",1,"u"],cellCount:["uint",1,"u"],blockSum:["uint",1,"u"],blockOff:["uint",1,"u"]},Za=class{renderer;shared;attrs={};constructor(s,e=!0){this.renderer=s,this.shared=e}alloc=(s,e,a)=>{const[,t,i]=Ls[s],r=Math.max(1,Math.ceil(e/4/t)),n=i==="f"?new Float32Array(r*t):new Uint32Array(r*t);a&&n.set(a);const v=s==="pos"||s==="foam"?new ms(n,t):new qt(n,t);if(this.attrs[s]=v,!this.shared)return;const f=this.renderer.backend;return f.createStorageAttribute(v),f.get(v).buffer};live=!1;upload=(s,e)=>{if(!this.live)return;const a=this.attrs[s];a.array.set(e),a.needsUpdate=!0};node(s){const[e,a]=Ls[s],t=this.attrs[s];return Ua(t,e,t.array.length/a)}},ei=class{sim;bufs;kernels={};buffers;forces=[];sdfs=[];time=Ge(0);dt=Ge(0);n=Ge(0,"uint");numCells=Ge(0,"uint");cell=Ge(0);gx=Ge(0,"uint");gy=Ge(0,"uint");gz=Ge(0,"uint");numColliders=Ge(0,"uint");pv=Array.from({length:60},()=>new Ra);pa=Xa(this.pv,"vec4");constructor(s,e){this.sim=s,this.bufs=e,this.buffers=e;const a=e,{n:t,numCells:i}=s,r=u=>a.node(u),n=this;{const u=r("posS"),x=r("predS"),A=r("velS");this.kernels.velUpdate=de(()=>{const y=_e;O(y.lessThan(n.n),()=>{const V=A.element(y);V.assign(De(x.element(y).xyz.sub(u.element(y).xyz).div(n.dt),V.w))})})().compute(t,[128])}{const u=r("cellCount").toAtomic();this.kernels.clear=de(()=>{const x=_e;O(x.lessThan(n.numCells),()=>{Wa(u.element(x),U(0))})})().compute(i,[128])}{const u=r("pred"),x=r("cellRank"),A=r("cellCount").toAtomic();this.kernels.count=de(()=>{const y=_e;O(y.lessThan(n.n),()=>{const V=He(lt(Gs(u.element(y).xyz.div(n.cell))),lt(0),lt(n.gx,n.gy,n.gz).sub(1)),c=U(V.x).add(n.gx.mul(U(V.y).add(n.gy.mul(U(V.z))))).toVar();x.element(y).assign(Ya(c,Na(A.element(c),U(1))))})})().compute(t,[128])}const v=Math.ceil(i/Xe);{const u=r("cellCount"),x=r("blockSum"),A=is("uint",256);this.kernels.scanReduce=de(()=>{const y=as,V=Ct.x.mul(Xe).add(y.mul(4)),c=U(0).toVar();Ie(4,({i:b})=>{const p=V.add(U(b));O(p.lessThan(n.numCells),()=>{c.addAssign(u.element(p))})}),A.element(y).assign(c),ct();const k=U(128).toVar();Ie(k.greaterThan(0),()=>{O(y.lessThan(k),()=>{A.element(y).addAssign(A.element(y.add(k)))}),ct(),k.shiftRightAssign(1)}),O(y.equal(0),()=>{x.element(Ct.x).assign(A.element(U(0)))})})().compute(v*256,[256])}const f=(u,x)=>{const A=U(1).toVar();Ie(A.lessThan(256),()=>{const y=U(0).toVar();O(x.greaterThanEqual(A),()=>{y.assign(u.element(x.sub(A)))}),ct(),u.element(x).addAssign(y),ct(),A.shiftLeftAssign(1)})};{const u=r("blockSum"),x=r("blockOff"),A=is("uint",256),y=v,V=Math.ceil(y/256);this.kernels.scanBlocks=de(()=>{const c=as,k=c.mul(V),b=k.add(V).min(y),p=U(0).toVar(),l=k.toVar();Ie(l.lessThan(b),()=>{p.addAssign(u.element(l)),l.addAssign(1)}),A.element(c).assign(p),ct(),f(A,c);const h=Ve(c.greaterThan(0),A.element(c.sub(1).max(0)),U(0)).toVar();l.assign(k),Ie(l.lessThan(b),()=>{x.element(l).assign(h),h.addAssign(u.element(l)),l.addAssign(1)})})().compute(256,[256])}{const u=r("cellCount"),x=r("blockOff"),A=r("cellStart"),y=is("uint",256);this.kernels.scanApply=de(()=>{const V=as,c=Ct.x.mul(Xe).add(V.mul(4)).toVar(),k=Ve(c.lessThan(n.numCells),u.element(c),U(0)).toVar(),b=Ve(c.add(1).lessThan(n.numCells),u.element(c.add(1)),U(0)).toVar(),p=Ve(c.add(2).lessThan(n.numCells),u.element(c.add(2)),U(0)).toVar(),l=Ve(c.add(3).lessThan(n.numCells),u.element(c.add(3)),U(0)).toVar();y.element(V).assign(k.add(b).add(p).add(l)),ct(),f(y,V);const h=x.element(Ct.x).toVar();O(V.greaterThan(0),()=>{h.addAssign(y.element(V.sub(1)))});const m=(g,o)=>{O(c.add(g).lessThan(n.numCells),()=>{A.element(c.add(g)).assign(h)}),h.addAssign(o)};m(0,k),m(1,b),m(2,p),m(3,l)})().compute(v*256,[256])}this.buildSolver()}helpers(){const s=this,e=this.pa,a=b=>e.element(b),t=a(0).w,i=a(5).x,r=a(6).x,n=a(6).y,v=a(6).w,f=de(([b])=>{const p=t.mul(t).sub(b);return r.mul(p).mul(p).mul(p)}),u=de(([b])=>{const p=b.mul(U(747796405)).add(U(2891336453)).toVar();return p.assign(p.shiftRight(p.shiftRight(U(28)).add(U(4))).bitXor(p).mul(U(277803737))),p.shiftRight(U(22)).bitXor(p)}).setLayout({name:"hash",type:"uint",inputs:[{name:"x",type:"uint"}]}),x=de(([b])=>{const p=u(b).toVar(),l=u(p).toVar(),h=u(l).toVar();return re(ue(p),ue(l),ue(h)).div(4294967295).mul(2).sub(1)}).setLayout({name:"hash3",type:"vec3",inputs:[{name:"x",type:"uint"}]}),A=de(([b,p,l,h])=>{const m=re(0).toVar();return O(p.lessThan(t.mul(1e-5)),()=>{const g=Ka(x(u(Os(l,h)).bitXor(bt(l,h))).add(re(.001)));m.assign(n.negate().mul(t).mul(t).mul(Ve(l.lessThan(h),g,g.negate())))}).Else(()=>{const g=t.sub(p);m.assign(n.negate().mul(g).mul(g).div(p).mul(b))}),m}),y=(b,p)=>{const l=Rt(b.xyz,p).mul(2);return p.add(b.w.mul(l)).add(Rt(b.xyz,l))},V=de(([b,p])=>{const l=re(v).add(x(p.bitXor(U(2654435769))).mul(.5).add(.5).mul(v.mul(.5))).toVar(),h=He(b,l,a(0).xyz.sub(l)).toVar(),m=a(9);O(m.w.greaterThan(0),()=>{const g=h.sub(m.xyz).toVar(),o=Se(g),d=m.w.add(l.x);O(o.lessThan(d),()=>{h.assign(m.xyz.add(Ve(o.greaterThan(1e-6),g.div(o),re(0,1,0)).mul(d)))})}),Ie({start:U(0),end:s.numColliders,type:"uint",name:"k"},({k:g})=>{const o=e.element(U(12).add(g.mul(3))).toVar(),d=e.element(U(13).add(g.mul(3))).toVar(),z=e.element(U(14).add(g.mul(3))).toVar(),w=l.x;O(o.w.equal(1),()=>{const T=h.sub(o.xyz).toVar(),S=Se(T),q=d.x.add(w);O(S.lessThan(q),()=>{h.assign(o.xyz.add(Ve(S.greaterThan(1e-6),T.div(S),re(0,1,0)).mul(q)))})}).Else(()=>{const T=y(De(z.xyz.negate(),z.w),h.sub(o.xyz)).toVar(),S=d.xyz.add(re(w)).toVar(),q=S.sub(Ha(T)).toVar();O(q.x.greaterThan(0).and(q.y.greaterThan(0)).and(q.z.greaterThan(0)),()=>{const j=T.toVar();O(q.x.lessThanEqual(q.y).and(q.x.lessThanEqual(q.z)),()=>{j.x.assign(Ve(T.x.greaterThanEqual(0),S.x,S.x.negate()))}).ElseIf(q.y.lessThanEqual(q.z),()=>{j.y.assign(Ve(T.y.greaterThanEqual(0),S.y,S.y.negate()))}).Else(()=>{j.z.assign(Ve(T.z.greaterThanEqual(0),S.z,S.z.negate()))}),h.assign(o.xyz.add(y(z,j)))})})});for(const g of s.sdfs){const o=v.mul(.5),d=ue(g(h,s.time)).toVar();O(d.lessThan(l.x),()=>{const z=re(o,0,0),w=re(0,o,0),T=re(0,0,o),S=re(ue(g(h.add(z),s.time)).sub(ue(g(h.sub(z),s.time))),ue(g(h.add(w),s.time)).sub(ue(g(h.sub(w),s.time))),ue(g(h.add(T),s.time)).sub(ue(g(h.sub(T),s.time)))).toVar(),q=Se(S).toVar();O(q.greaterThan(1e-9),()=>{h.subAssign(S.div(q).mul(d.sub(l.x)))})})}return h});return{v:a,h:t,rho0:i,Wpoly6:f,gradSpiky:A,clampBox:V,cellCoord:b=>He(lt(Gs(b.div(a(7).w))),lt(0),lt(s.gx,s.gy,s.gz).sub(1)),cellIndex:(b,p,l)=>U(b).add(s.gx.mul(U(p).add(s.gy.mul(U(l)))))}}neighbors(s,e,a,t,i){const r=this,n=Math.round(this.sim.h/this.sim.cell),v=s.cellCoord(t).toVar(),f=bt(v.x.sub(n),Ne(0)).toVar(),u=Os(v.x.add(n),Ne(r.gx).sub(1)).toVar();Ie({start:Ne(-n),end:Ne(n),condition:"<=",type:"int",name:"dz"},({dz:x})=>{Ie({start:Ne(-n),end:Ne(n),condition:"<=",type:"int",name:"dy"},({dy:A})=>{const y=v.y.add(A).toVar(),V=v.z.add(x).toVar();O(y.lessThan(0).or(V.lessThan(0)).or(y.greaterThanEqual(Ne(r.gy))).or(V.greaterThanEqual(Ne(r.gz))),()=>{Qa()});const c=s.cellIndex(f,y,V).toVar(),k=s.cellIndex(u,y,V).toVar();Ie({start:e.element(c).toVar(),end:e.element(k).add(a.element(k)).toVar(),type:"uint",name:"j"},({j:b})=>{i(b)})})})}buildSolver(){const s=this,e=this.bufs,a=this.sim.n,t=u=>e.node(u),i=this.helpers(),{v:r,h:n,rho0:v}=i,f=r(1).w;{const u=t("pos"),x=t("vel"),A=t("pred");this.kernels.predict=de(()=>{const y=_e;O(y.lessThan(s.n),()=>{const V=u.element(y).xyz.toVar(),c=x.element(y).xyz.add(r(1).xyz.mul(f)).toVar();if(s.forces.length){const p=c.toVar();for(const l of s.forces)c.addAssign(re(l(V,p,s.time)).mul(f))}O(r(3).w.greaterThan(0),()=>{const p=Se(V.sub(r(2).xyz)).toVar();O(p.lessThan(r(2).w),()=>{const l=ue(1).sub(p.div(r(2).w));c.assign(Gt(c,r(3).xyz,He(l.mul(l).mul(r(3).w),0,1)))})});const k=r(10);O(k.w.greaterThan(0).and(V.y.lessThan(r(8).z)).and(Se(V.xz.sub(k.xy)).lessThan(k.z)),()=>{c.assign(re(c.x.mul(.8),bt(c.y,k.w),c.z.mul(.8)))});const b=Se(c).toVar();O(b.greaterThan(r(7).y),()=>{c.mulAssign(r(7).y.div(b))}),x.element(y).assign(De(c,x.element(y).w)),A.element(y).assign(De(i.clampBox(V.add(c.mul(f)),y),0))})})().compute(a,[128])}{const u=t("pos"),x=t("vel"),A=t("pred"),y=t("cellRank"),V=t("cellStart"),c=t("posS"),k=t("velS"),b=t("predS"),p=t("foam"),l=t("foamS");this.kernels.scatter=de(()=>{const h=_e;O(h.lessThan(s.n),()=>{const m=y.element(h).toVar(),g=V.element(m.x).add(m.y).toVar();c.element(g).assign(u.element(h)),k.element(g).assign(x.element(h)),b.element(g).assign(A.element(h))})})().compute(a,[128]),this.kernels.scatterFoam=de(()=>{const h=_e;O(h.lessThan(s.n),()=>{const m=y.element(h).toVar();l.element(V.element(m.x).add(m.y)).assign(p.element(h))})})().compute(a,[128])}{const u=t("predS"),x=t("cellStart"),A=t("cellCount"),y=t("predL");this.kernels.lambda=de(()=>{const V=_e;O(V.lessThan(s.n),()=>{const c=u.element(V).xyz.toVar(),k=n.mul(n).toVar(),b=ue(0).toVar(),p=re(0).toVar(),l=ue(0).toVar();this.neighbors(i,x,A,c,m=>{const g=c.sub(u.element(m).xyz).toVar(),o=We(g,g).toVar();O(o.lessThan(k),()=>{b.addAssign(i.Wpoly6(o)),O(m.notEqual(V),()=>{const d=i.gradSpiky(g,Et(o),V,m).div(v).toVar();p.addAssign(d),l.addAssign(We(d,d))})})});const h=bt(b.div(v).sub(1),0);y.element(V).assign(De(c,h.negate().div(l.add(We(p,p)).add(r(5).y))))})})().compute(a,[128])}{const u=t("predL"),x=t("cellStart"),A=t("cellCount"),y=t("predS");this.kernels.delta=de(()=>{const V=_e;O(V.lessThan(s.n),()=>{const c=u.element(V).toVar(),k=c.xyz.toVar(),b=c.w.toVar(),p=n.mul(n).toVar(),l=re(0).toVar();this.neighbors(i,x,A,k,m=>{O(m.notEqual(V),()=>{const g=u.element(m).toVar(),o=k.sub(g.xyz).toVar(),d=We(o,o).toVar();O(d.lessThan(p),()=>{const z=i.Wpoly6(d).div(r(6).z).toVar(),w=z.mul(z).toVar(),T=r(5).z.negate().mul(w).mul(w);l.addAssign(b.add(g.w).add(T).mul(i.gradSpiky(o,Et(d),V,m)))})})}),l.mulAssign(r(8).x.div(v));const h=Se(l).toVar();O(h.greaterThan(r(7).z),()=>{l.mulAssign(r(7).z.div(h))}),y.element(V).assign(De(i.clampBox(k.add(l),V),0))})})().compute(a,[128])}{if(te.debug)throw new Error("TSL solver: foam debug modes (fdbg) are WGSL-only");const u=t("predS"),x=t("velS"),A=t("cellStart"),y=t("cellCount"),V=t("foamS"),c=t("pos"),k=t("vel"),b=t("foam"),[p,l]=te.ta,[h,m]=te.ke;this.kernels.final=de(()=>{const g=_e;O(g.lessThan(s.n),()=>{const o=u.element(g).xyz.toVar(),d=x.element(g).xyz.toVar(),z=n.mul(n).toVar(),w=x.element(g).w.toVar(),T=re(0).toVar(),S=re(0).toVar(),q=re(0).toVar(),j=i.Wpoly6(ue(0)).toVar(),B=We(d,d).mul(.5).greaterThan(h).toVar(),M=ue(0).toVar(),C=r(8).y;this.neighbors(i,A,y,o,I=>{O(I.notEqual(g),()=>{const D=o.sub(u.element(I).xyz).toVar(),le=We(D,D).toVar();O(le.lessThan(z),()=>{const ke=x.element(I).toVar(),pe=ke.xyz.sub(d).toVar(),Ae=i.Wpoly6(le).toVar();T.addAssign(pe.mul(Ae)),j.addAssign(Ae);const J=Se(pe).toVar();O(B.and(J.greaterThan(1e-6)),()=>{const we=Et(le).toVar();M.addAssign(J.mul(ue(1).sub(We(pe.negate().div(J),D.div(bt(we,1e-6))))).mul(ue(1).sub(we.div(n))))}),O(C.greaterThan(0),()=>{const we=i.gradSpiky(D,Et(le),g,I).toVar();S.addAssign(Rt(we,pe)),q.addAssign(ke.w.sub(w).mul(we))})})})}),S.divAssign(v);const E=d.add(r(5).w.mul(T).div(v)).toVar();O(C.greaterThan(0),()=>{const I=Se(q).toVar();O(I.greaterThan(1e-9),()=>{E.addAssign(f.mul(C).mul(Rt(q.div(I),S)))})});const $=Se(E).toVar();O($.greaterThan(r(7).y),()=>{E.mulAssign(r(7).y.div($))}),k.element(g).assign(De(E,Se(S)));const W=We(E,E).mul(.5).toVar(),L=He(M.sub(p).div(l-p),0,1).mul(He(W.sub(h).div(m-h),0,1));b.element(g).assign(He(V.element(g).mul(Ja(f.negate().div(te.life))).add(f.mul(te.rate).mul(L)),0,1)),c.element(g).assign(De(o,j.div(v)))})})().compute(a,[128])}}rebuild(){this.buildSolver()}syncParams(){const s=new Float32Array(this.sim.paramData),e=new Uint32Array(this.sim.paramData);this.dt.value=s[7],this.gx.value=e[16],this.gy.value=e[17],this.gz.value=e[18],this.n.value=e[19],this.numCells.value=e[28],this.cell.value=s[31],this.numColliders.value=e[44];for(let a=0;a<this.pv.length;a++)this.pv[a].fromArray(s,4*a)}};function ti(s){if(typeof s.shape!="object")return s;const{radius:e,height:a=2*s.shape.cylinder.radius,depth:t}=s.shape.cylinder,i=2*e+.02;return{...s,shape:"cylinder",box:[i,a,i],blocks:s.blocks??[{o:[0,0,0],s:[i,t??.3*a,i]}]}}function si(s,e){const a=s.fillMask;if(s.shape!=="cylinder")return a;const t=Math.min(e[0],e[2])/2-.02,i=e[0]/2,r=e[2]/2;return(n,v,f)=>Math.hypot(n-i,f-r)<t&&(!a||a(n,v,f))}var ai=class extends Error{name="FluidUnsupportedError"},Ds=class Ut{renderer3;sim;count;spacing;positions;foam;foamTarget;get device(){return this.renderer3.backend.device}wgsl;target;paused=!1;profiler;tsl;tslKernels=new Set;renderer;constructor(e,a,t,i,r,n,v){this.renderer3=e,this.foam=n,this.foamTarget=v,this.wgsl=a,this.sim=t,this.count=t.n,this.spacing=t.d,this.positions=i,this.target=r}static async isSupported(e){return await e.init(),e.backend.isWebGPUBackend===!0}static async create(e,a={}){await e.init();const t=e.backend;if(!await Ut.isSupported(e))throw new ai("particle-fluids needs the WebGPU backend; three.js is on its WebGL2 fallback");a=ti(a);const i=a.box??[2,1.4,1],r={targetCount:a.count??32768,box:i,block:[.75,1.1,1],blocks:a.blocks,fillMask:si(a,i),substeps:a.substeps??2,iterations:a.iterations??2,cellDiv:2},n=(a.solver??"tsl")==="tsl",v=!n||!!a.withReference||!!a.wgslPasses,f=n?new Za(e,v):void 0;f&&(r.alloc=f.alloc,a.withReference||(r.wgsl=!1,r.upload=f.upload));const u=new La(v?t.device:void 0,r);let x;if(f){const A=f.attrs.pos,y=f.attrs.foam;x=new Ut(e,v,u,A,u.buffers.pos,y,u.buffers.foam)}else{const A=new ms(u.n,4);t.createStorageAttribute(A);const y=t.get(A).buffer;if(!y)throw new Error("three.js did not allocate the storage attribute");const V=new ms(u.n,1);t.createStorageAttribute(V),x=new Ut(e,!0,u,A,y,V,t.get(V).buffer)}if(f&&(x.tsl=new ei(u,f),x.tslKernels=new Set(Object.keys(x.tsl.kernels)),x.renderer=e),a.shape==="cylinder"){if(!x.tsl)throw new Error("shape 'cylinder' needs the TSL solver");const A=Math.min(i[0],i[2])/2,y=i[0]/2,V=i[2]/2;x.addSdfCollider(c=>oe(A).sub(kt(c.x.sub(y),c.z.sub(V)).length()))}return x.copyOut(),x}frame=null;get center(){const e=this.sim.box;return[e[0]/2,0,e[2]/2]}centeredFrame(){const e=new xs,a=new xs,t=this.center;return e.name="fluid.tank",a.name="fluid.frame",a.position.set(-t[0],0,-t[2]),e.add(a),this.frame=a,e}gravity=new H(0,-9.81,0);colliders=[];addSphereCollider(e,a){return this.add({object:e,kind:"sphere",size:new H(a,a,a)})}addBoxCollider(e,a){const t=Array.isArray(a)?new H(...a):a.clone();return this.add({object:e,kind:"box",size:t})}time=0;addForce(e){return this.needTsl("addForce").forces.push(e),this.tsl.rebuild(),e}addJet(e){const a=new H(...e.direction??[0,1,0]).normalize(),t={position:se(new H(...e.position)),direction:se(a),radius:se(e.radius??.07),length:se(e.length??.25),speed:se(e.speed??3),gain:se(e.gain??30)},i=t,r=(n,v)=>{const f=n.sub(i.position),u=f.dot(i.direction),x=f.sub(i.direction.mul(u)).length(),A=u.greaterThan(0).and(u.lessThan(i.length)).and(x.lessThan(i.radius)),y=i.speed.sub(v.dot(i.direction)).max(0).mul(i.gain);return i.direction.mul(A.select(y,oe(0)))};return this.addForce(r),t.remove=()=>this.removeForce(r),t}removeForce(e){const a=this.needTsl("removeForce"),t=a.forces.indexOf(e);t>=0&&(a.forces.splice(t,1),a.rebuild())}addSdfCollider(e){return this.needTsl("addSdfCollider").sdfs.push(e),this.tsl.rebuild(),e}removeSdfCollider(e){const a=this.needTsl("removeSdfCollider"),t=a.sdfs.indexOf(e);t>=0&&(a.sdfs.splice(t,1),a.rebuild())}needTsl(e){if(!this.tsl)throw new Error(`${e} needs the TSL solver (FluidSimulation.create with solver: 'tsl', the default)`);return this.tsl}removeCollider(e){this.colliders=this.colliders.filter(a=>a!==e)}add(e){if(this.colliders.length>=16)throw new Error("at most 16 colliders");return this.colliders.push(e),e}syncColliders(){const e=new Ye,a=new $s;this.frame&&(this.frame.updateWorldMatrix(!0,!1),e.copy(this.frame.matrixWorld).invert(),this.frame.getWorldQuaternion(a));const t=this.gravity.clone().applyQuaternion(a.clone().invert());this.sim.gravity=[t.x,t.y,t.z];const i=new H,r=new $s,n=new H,v=new H(1,1,1);this.frame&&this.frame.getWorldScale(v),this.sim.colliders=this.colliders.map(f=>{f.object.updateWorldMatrix(!0,!1),f.object.matrixWorld.decompose(i,r,n),i.applyMatrix4(e),r.premultiply(a.clone().invert());const u=new Float32Array(12);return u.set([i.x,i.y,i.z,f.kind==="sphere"?1:2],0),f.kind==="sphere"?u[4]=f.size.x/v.x:u.set([.5*f.size.x*n.x/v.x,.5*f.size.y*n.y/v.y,.5*f.size.z*n.z/v.z],4),u.set([r.x,r.y,r.z,r.w],8),u})}reset(){this.sim.reset(),this.copyOut(),this.time=0}step(e=1/60){if(this.paused)return;if(this.syncColliders(),this.sim.writeParams([0,0,0],[0,0,0],0,Math.min(e,1/30)),this.time+=Math.min(e,1/30),this.tsl&&(this.tsl.time.value=this.time),this.tsl&&(this.tslKernels.size||!this.sim.hasWgsl)){this.stepMixed();return}const a=this.device.createCommandEncoder({label:"fluid.step"}),t=this.profiler?.slot("sim"),i=a.beginComputePass({label:"fluid.sim",...t?{timestampWrites:t}:{}});this.sim.encode(i),i.end(),this.target!==this.sim.buffers.pos&&(a.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),a.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4)),this.device.queue.submit([a.finish()])}stepMixed(){const e=this.tsl,a=this.renderer;e.syncParams();let t=null,i=null,r=[];const n=()=>{t&&(i.end(),this.device.queue.submit([t.finish()]),t=null,i=null)},v=()=>{r.length&&(a.compute(r),r=[],e.buffers.live=!0)};for(const f of this.sim.schedule()){if((this.tslKernels.has(f)||!this.sim.hasWgsl)&&e.kernels[f]){n(),r.push(e.kernels[f]);continue}v(),t||(t=this.device.createCommandEncoder({label:"fluid.step"}),i=t.beginComputePass({label:"fluid.sim"})),this.sim.dispatch(i,f)}n(),v()}copyOut(e=!1){if(this.target===this.sim.buffers.pos)return;const a=this.device.createCommandEncoder();a.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),e&&a.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4),this.device.queue.submit([a.finish()])}},{Fn:je,If:tt,Discard:ws,float:Oe,uint:rs,int:ne,vec2:Ft,vec3:Yt,vec4:he,uniform:ee,storage:Xt,attribute:Qt,varying:Ze,instanceIndex:ks,dot:ft,sqrt:St,clamp:Ns,exp:ii,abs:Je,select:fe,determinant:$t,mat2:It,dFdx:Ws,dFdy:Us,min:ri,max:ns,mix:Ys}=vt,ni=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);function Ts(s){const e=new Ea;return e.setAttribute("corner",new zs(ni,2)),e.setAttribute("position",new zs(new Float32Array(18),3)),e.instanceCount=s,e}function jt(s,e){const a=new Ht(s,e);return a.frustumCulled=!1,a}var As=s=>{s.blending=Fa,s.blendSrc=s.blendDst=s.blendSrcAlpha=s.blendDstAlpha=$a,s.transparent=!0,s.depthTest=s.depthWrite=!1},Vs=new Ca,oi=class{view=ee(new Ye);proj=ee(new Ye);radius=ee(0);spray=ee(.3);depthScene=new At;thickScene=new At;geo;constructor(s,e){const a=this;this.geo=Ts(e);const t=Xt(s,"vec4",e).toReadOnly().element(ks),i=Ze(Qt("corner","vec2"),"vUv"),r=Ze(a.view.mul(he(t.xyz,1)).xyz,"vCenter"),n=je(()=>{const A=he(2,2,2,1).toVar();return tt(t.w.greaterThanEqual(a.spray),()=>{const y=a.view.mul(he(t.xyz,1)).xyz.add(Yt(Qt("corner","vec2").mul(a.radius),0));A.assign(a.proj.mul(he(y,1)))}),A})(),v=ft(i,i),f=()=>{const A=new Dt;return A.vertexNode=n,A.side=Wt,A},u=f();u.fragmentNode=je(()=>{tt(v.greaterThan(1),()=>{ws()});const A=Yt(i,St(Oe(1).sub(v)));return he(r.add(A.mul(a.radius)).z.negate(),0,0,1)})(),u.depthNode=je(()=>{const A=Yt(i,St(Oe(1).sub(v))),y=a.proj.mul(he(r.add(A.mul(a.radius)),1));return y.z.div(y.w)})(),u.depthFunc=ha,u.blending=fa,this.depthScene.add(jt(this.geo,u));const x=f();x.fragmentNode=je(()=>(tt(v.greaterThan(1),()=>{ws()}),he(St(Oe(1).sub(v)).mul(2).mul(a.radius),0,0,1)))(),As(x),this.thickScene.add(jt(this.geo,x))}},li=class{L=ee(new H);u=ee(new H);v=ee(new H);box=ee(new H);o=ee(new Re);ext=ee(new Re);fsize=ee(new Re);radius=ee(0);sMax=ee(0);sRange=ee(1);spray=ee(.3);splat=ee(1);flip=ee(new Re);nx=ee(0,"uint");ny=ee(0,"uint");depthScene=new At;splatScene=new At;meshScene=new At;constructor(s,e,a,t,i){const r=this,n=-1e9;{const p=Xt(s,"vec4",e).toReadOnly().element(ks),l=he(Ys(p.x,r.box.x.sub(p.x),r.flip.x),p.y,Ys(p.z,r.box.z.sub(p.z),r.flip.y),p.w),h=Qt("corner","vec2"),m=Ze(h,"vUv"),g=Ze(ft(l.xyz,r.L),"vS"),o=new Dt;o.vertexNode=je(()=>{const d=he(2,2,2,1).toVar();return tt(l.w.greaterThanEqual(r.spray),()=>{const z=Ft(ft(l.xyz,r.u),ft(l.xyz,r.v)).add(h.mul(r.radius)).sub(r.o).div(r.ext);d.assign(he(z.x.mul(2).sub(1),Oe(1).sub(z.y.mul(2)),.5,1))}),d})(),o.fragmentNode=he(0),o.depthNode=je(()=>{const d=ft(m,m);tt(d.greaterThan(1),()=>{ws()});const z=g.add(r.radius.mul(St(Oe(1).sub(d))));return Ns(r.sMax.sub(z).div(r.sRange),0,1)})(),o.depthFunc=ha,o.blending=fa,o.side=Wt,o.colorWrite=!1,this.depthScene.add(jt(Ts(e),o))}const v=i[0]*i[1],f=Xt(a,"float",v).toReadOnly(),u=Xt(t,"vec4",v).toReadOnly(),x=(p,l)=>p.greaterThanEqual(0).and(l.greaterThanEqual(0)).and(p.lessThan(ne(r.nx))).and(l.lessThan(ne(r.ny))),A=(p,l)=>rs(l).mul(r.nx).add(rs(p)),y=(p,l)=>fe(x(p,l),f.element(fe(x(p,l),A(p,l),rs(0))),Oe(n)),V=(p,l)=>u.element(A(p,l)),c=(p,l)=>{const h=fe(p.x.lessThan(0).and(l.x.lessThan(0)),p.x.div(l.x),Oe(0)).toVar(),m=fe(p.y.lessThan(0).and(l.z.lessThan(0)),p.y.div(l.z),Oe(0)).toVar(),g=ns(h,m).toVar(),o=Ft(p).toVar();return tt(g.greaterThan(0),()=>{const d=Yt(p.x,0,p.y).sub(l.mul(g)).toVar();tt(h.greaterThanEqual(m),()=>{o.assign(Ft(d.y.negate(),d.z))}).Else(()=>{o.assign(Ft(d.x,d.y.negate()))})}),o},k=p=>c(p,r.L.negate()),b=p=>{const l=p.add(r.box.y).div(r.box.xz.add(r.box.y));return he(l.x.mul(2).sub(1),Oe(1).sub(l.y.mul(2)),0,1)};{const p=Qt("corner","vec2"),l=ks,h=ne(l.mod(r.nx)),m=ne(l.div(r.nx)),g=(T,S)=>{const q=V(T,S);return fe(y(T,S).greaterThan(n),q.xy,k(q.zw))},o=je(()=>{const T=V(h,m).toVar(),S=g(h,m).toVar(),q=fe(h.add(1).lessThan(ne(r.nx)),V(h.add(1),m).zw,V(h.sub(1),m).zw),j=fe(m.add(1).lessThan(ne(r.ny)),V(h,m.add(1)).zw,V(h,m.sub(1)).zw),B=r.fsize.div(r.box.xz.add(r.box.y)),M=Je($t(It(q.sub(T.zw).mul(B),j.sub(T.zw).mul(B)))).toVar(),C=fe(h.add(1).lessThan(ne(r.nx)),h.add(1),h.sub(1)),E=fe(m.add(1).lessThan(ne(r.ny)),m.add(1),m.sub(1)),$=Je($t(It(g(C,m).sub(S).mul(B),g(h,E).sub(S).mul(B))));return he(S,M,r.splat.mul(Ns(St($.div(ns(M,1e-6))),.5,2.5)).toVar())})(),d=Ze(o,"vSplat");d.w.mul(3);const z=new Dt;z.vertexNode=je(()=>he(b(o.xy).xy.add(p.mul(o.w.mul(3)).div(r.fsize).mul(2)),0,1))();const w=Ze(p.mul(o.w.mul(3)),"vD");z.fragmentNode=je(()=>{const T=d.w.mul(d.w),S=ii(ft(w,w).negate().div(T.mul(2))).div(T.mul(6.2831853));return he(d.z.mul(S),0,0,0)})(),As(z),z.side=Wt,this.splatScene.add(jt(Ts(v),z))}{const p=(i[0]-1)*(i[1]-1),l=new ys;l.setAttribute("position",new zs(new Float32Array(p*6*3),3));const h=vs,m=new Dt,g=je(()=>{const d=h.div(3),z=h.mod(3),w=d.div(2),T=ne(w.mod(r.nx.sub(1))),S=ne(w.div(r.nx.sub(1))),q=d.mod(2).equal(1),j=fe(q,ne(1),ne(0)),B=ne(0),M=ne(1),C=fe(q,ne(1),ne(0)),E=ne(0),$=ne(1),W=y(T.add(j),S.add(B)).toVar(),L=y(T.add(M),S.add(C)).toVar(),I=y(T.add(E),S.add($)).toVar(),D=W.greaterThan(n).and(L.greaterThan(n)).and(I.greaterThan(n)).and(Je(W.sub(L)).lessThan(r.radius.mul(4))).and(Je(L.sub(I)).lessThan(r.radius.mul(4))).and(Je(I.sub(W)).lessThan(r.radius.mul(4))),le=fe(z.equal(0),j,fe(z.equal(1),M,E)),ke=fe(z.equal(0),B,fe(z.equal(1),C,$)),pe=V(T.add(le),S.add(ke)).toVar(),Ae=fe(D,pe.xy,k(pe.zw));return he(pe.zw,Ae)})();m.vertexNode=b(g.zw);const o=Ze(g,"vMesh");m.fragmentNode=je(()=>{const d=Je($t(It(Ws(o.xy),Us(o.xy)))),z=Je($t(It(Ws(o.zw),Us(o.zw))));return he(ri(d.div(ns(z,1e-12)),12),0,0,0)})(),As(m),m.side=Wt,this.meshScene.add(jt(l,m))}}},qs=`
struct Cam {
  view: mat4x4f,
  proj: mat4x4f,
  invView: mat4x4f,
  eye: vec3f, radius: f32,
  boxSize: vec3f, mode: f32,
  lightDir: vec3f, thicknessScale: f32,
  absorb: vec3f, refractScale: f32,
  size: vec2f, focal: vec2f,
  filterRadius: f32, filterFalloff: f32, maxFilterPx: f32, filterMode: f32,
  lightDirView: vec3f, camDist: f32,
  nrfThreshold: f32, nrfClamp: f32, thickBlurPx: f32, sprayDensity: f32,
  normalSource: f32, caustics: f32, foam: f32, anisoScale: f32, // caustics: strength of the floor caustic map (0 = off); foam: 0/1; anisoScale: ellipsoid sprite size
  obstacle: vec4f, // sphere obstacle in the tank: centre, radius (0 = none)
  cfEdge: f32, _p0: f32, _p1: f32, _p2: f32, // cfEdge 1: curvature flow mirrors across slope-relative edges
}
@group(0) @binding(0) var<uniform> cam: Cam;

fn env(d: vec3f) -> vec3f {
  let up = max(d.y, 0.0);
  let sky = mix(vec3f(0.80, 0.86, 0.92), vec3f(0.22, 0.42, 0.78), pow(up, 0.6));
  let gnd = vec3f(0.32, 0.30, 0.27);
  var c = mix(gnd, sky, smoothstep(-0.03, 0.03, d.y));
  let s = max(dot(d, cam.lightDir), 0.0);
  c += vec3f(1.0, 0.95, 0.85) * (pow(s, 900.0) * 8.0 + pow(s, 12.0) * 0.18);
  return c;
}

struct FsIn { @builtin(position) pos: vec4f }
@vertex fn vsTri(@builtin(vertex_index) vi: u32) -> FsIn {
  let p = vec2f(f32((vi << 1u) & 2u), f32(vi & 2u));
  return FsIn(vec4f(p * 2.0 - 1.0, 0.0, 1.0));
}

// view-space position from pixel and linear eye depth
fn viewPos(px: vec2i, z: f32) -> vec3f {
  let ndc = vec2f((f32(px.x) + 0.5) / cam.size.x * 2.0 - 1.0, 1.0 - (f32(px.y) + 0.5) / cam.size.y * 2.0);
  return vec3f(ndc.x * z / cam.focal.x, ndc.y * z / cam.focal.y, -z);
}
`,ci=`${qs}
@group(0) @binding(1) var<storage, read> particles: array<vec4f>;
struct PV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f }
@vertex fn vsParticle(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  // spray (density ratio below the threshold) is not part of the surface: cull the quad
  if (q.w < cam.sprayDensity) { return PV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c); }
  let p = c + vec3f(uv * cam.radius, 0.0);
  return PV(cam.proj * vec4f(p, 1.0), uv, c);
}
struct DepthOut { @location(0) depth: f32, @builtin(frag_depth) fragDepth: f32 }
@fragment fn fsDepth(in: PV) -> DepthOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let n = vec3f(in.uv, sqrt(1.0 - r2));
  let p = in.center + n * cam.radius;
  let clip = cam.proj * vec4f(p, 1.0);
  return DepthOut(-p.z, clip.z / clip.w);
}
@fragment fn fsThickness(in: PV) -> @location(0) f32 {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  return 2.0 * sqrt(1.0 - r2) * cam.radius * cam.thicknessScale;
}

// Spray: the isolated particles culled above, drawn as small soft droplets over the composite.
// Occlusion is tested by hand against the scene depth and the raw fluid depth (no depth attachment).
@group(0) @binding(2) var sceneDepth: texture_depth_2d;
@group(0) @binding(3) var fluidDepth: texture_2d<f32>;
struct SV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f, @location(2) a: f32 }
@vertex fn vsSpray(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  if (q.w >= cam.sprayDensity) { return SV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c, 0.0); }
  let p = c + vec3f(uv * cam.radius * 0.45, 0.0);
  // sparser = more transparent, so lone stragglers read as fine mist rather than snowballs
  let a = 0.2 + 0.4 * clamp(q.w / cam.sprayDensity, 0.0, 1.0);
  return SV(cam.proj * vec4f(p, 1.0), uv, c, a);
}
@fragment fn fsSpray(in: SV) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let px = vec2i(in.pos.xy);
  let clip = cam.proj * vec4f(in.center, 1.0);
  if (clip.z / clip.w > textureLoad(sceneDepth, px, 0)) { discard; }
  let fz = textureLoad(fluidDepth, px, 0).r;
  // at or behind the surface: a straggler of the sheet, not airborne spray
  if (fz > 0.0 && -in.center.z > fz - cam.radius) { discard; }
  let n = vec3f(in.uv, sqrt(1.0 - r2));
  let lit = 0.75 + 0.25 * max(dot(n, cam.lightDirView), 0.0);
  return vec4f(vec3f(0.93, 0.96, 1.0) * lit, in.a * (1.0 - r2 * r2));
}

// Foam: particles with a foam amount (sim.ts, final) drawn as soft white patches where they lie at
// or just below the visible surface; deeper ones fade out.
@group(0) @binding(4) var<storage, read> foam: array<f32>;
const FOAM_SURF = vec2f(0.8, 0.95);
struct FV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f, @location(2) a: f32 }
@vertex fn vsFoam(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> FV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  // only near the free surface (density below the bulk: fewer neighbours); foam carried inside the
  // bulk (bubbles) stays hidden, else every face of the water turns white
  let a = smoothstep(0.2, 0.7, foam[ii]) * (1.0 - smoothstep(FOAM_SURF.x, FOAM_SURF.y, q.w)) * cam.foam;
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  if (a <= 0.0 || q.w < cam.sprayDensity) { return FV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c, 0.0); }
  let p = c + vec3f(uv * cam.radius * 3.2, 0.0);
  return FV(cam.proj * vec4f(p, 1.0), uv, c, a);
}
@fragment fn fsFoam(in: FV) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let px = vec2i(in.pos.xy);
  // the depth buffer also holds the fluid spheres (incl. this particle's own): test a point in
  // front of them, so only scene geometry (walls, ball) occludes; the fluid is handled below
  let clip = cam.proj * vec4f(in.center + vec3f(0.0, 0.0, 3.0 * cam.radius), 1.0);
  if (clip.z / clip.w > textureLoad(sceneDepth, px, 0)) { discard; }
  let fz = textureLoad(fluidDepth, px, 0).r;
  var vis = 1.0;
  // depth below the front-most sphere at this pixel; the raw sphere depth is bumpy by about a
  // radius, so the first radius counts as "at the surface" (else foam shows only between spheres)
  if (fz > 0.0) { vis = 1.0 - smoothstep(cam.radius, 4.0 * cam.radius, -in.center.z - cam.radius - fz); }
  let w = (1.0 - r2) * (1.0 - r2);
  return vec4f(vec3f(0.95, 0.97, 1.0), 0.35 * in.a * vis * w);
}`,xa=`
struct Ssm { gw: u32, gh: u32, cell: f32, jump: f32, dir: vec2i, sil: f32, silW: f32 }
@group(0) @binding(1) var<uniform> ssm: Ssm;
fn nodeIdx(i: i32, j: i32) -> u32 { return u32(j) * ssm.gw + u32(i); }
fn inGrid(i: i32, j: i32) -> bool { return i >= 0 && j >= 0 && i < i32(ssm.gw) && j < i32(ssm.gh); }
// view-space position of node (i, j) at eye depth z (as viewPos, but at the node's pixel corner)
fn nodePos(i: i32, j: i32, z: f32) -> vec3f { return pixPos(vec2f(f32(i), f32(j)) * ssm.cell, z); }
fn pixPos(px: vec2f, z: f32) -> vec3f {
  let ndc = vec2f(px.x / cam.size.x * 2.0 - 1.0, 1.0 - px.y / cam.size.y * 2.0);
  return vec3f(ndc.x * z / cam.focal.x, ndc.y * z / cam.focal.y, -z);
}
// Continuity (the module declares zin, the node depths being read). A step counts as a break only
// if it is much larger than the local slope: the smaller one-sided step at either end. Smooth but
// steep (grazing) surfaces stay connected; silhouettes, where one side is flat, are cut.
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return 0.0; } return zin[nodeIdx(i, j)]; }
fn slopeAt(i: i32, j: i32, d: vec2i) -> f32 {
  let z = zAt(i, j);
  let f = zAt(i + d.x, j + d.y); let b = zAt(i - d.x, j - d.y);
  var s = 1e9;
  if (f > 0.0) { s = min(s, abs(f - z)); }
  if (b > 0.0) { s = min(s, abs(b - z)); }
  return select(0.0, s, s < 1e8);
}
fn cont(a: vec2i, b: vec2i) -> bool {
  let za = zAt(a.x, a.y); let zb = zAt(b.x, b.y);
  if (za <= 0.0 || zb <= 0.0) { return false; }
  let d = b - a;
  return abs(zb - za) <= ssm.jump + 1.5 * max(slopeAt(a.x, a.y, d), slopeAt(b.x, b.y, d));
}
// Cell (ci, cj): corners k = 0..3 at (0,0) (1,0) (1,1) (0,1); edge k runs from corner k to k+1.
// Silhouette nodes live per node: .xy on its +x edge, .zw on its +y edge (pixel coordinates).
fn cornerOf(k: u32) -> vec2i { return array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(1, 1), vec2i(0, 1))[k & 3u]; }
fn filledC(c: vec2i, k: u32) -> bool { let p = c + cornerOf(k); return zAt(p.x, p.y) > 0.0; }
// node and component holding edge k of cell c
fn edgeSlot(c: vec2i, k: u32) -> vec3i {
  switch (k & 3u) {
    case 0u: { return vec3i(c, 0); }
    case 1u: { return vec3i(c + vec2i(1, 0), 1); }
    case 2u: { return vec3i(c + vec2i(0, 1), 0); }
    default: { return vec3i(c, 1); }
  }
}
fn hasCross(c: vec2i, k: u32) -> bool { return filledC(c, k) != filledC(c, k + 1u); }`,di=`${qs}
${xa}
@group(0) @binding(2) var depthRaw: texture_2d<f32>;
@group(0) @binding(3) var<storage, read> zin: array<f32>;
@group(0) @binding(4) var<storage, read_write> zout: array<f32>;
@group(0) @binding(5) var<storage, read_write> nout: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> silOut: array<vec4f>;
@group(0) @binding(7) var<storage, read> silIn: array<vec4f>;

// 1. front-most depth of the pixels around the node
@compute @workgroup_size(8, 8)
fn init(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let c = vec2i(vec2f(g.xy) * ssm.cell);
  let r = i32(ceil(ssm.cell * 0.5));
  let dims = vec2i(textureDimensions(depthRaw)) - vec2i(1);
  var z = 1e9;
  for (var y = -r; y < r; y++) {
    for (var x = -r; x < r; x++) {
      let d = textureLoad(depthRaw, clamp(c + vec2i(x, y), vec2i(0), dims), 0).r;
      if (d > 0.0) { z = min(z, d); }
    }
  }
  zout[nodeIdx(i32(g.x), i32(g.y))] = select(0.0, z, z < 1e8);
}

// 2. one binomial (1 4 6 4 1)/16 pass along ssm.dir; neighbours that are empty or more than
//    ssm.jump away in depth are left out (and the weights renormalised)
@compute @workgroup_size(8, 8)
fn smoothNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zin[nodeIdx(i, j)];
  if (z <= 0.0) { zout[nodeIdx(i, j)] = 0.0; return; }
  // binomial weights; walk outwards on each side and stop at the first break
  var s = 6.0 * z; var ws = 6.0;
  for (var sgn = -1; sgn <= 1; sgn += 2) {
    let d = ssm.dir * sgn;
    let p1 = vec2i(i, j) + d;
    if (!cont(vec2i(i, j), p1)) { continue; }
    s += 4.0 * zAt(p1.x, p1.y); ws += 4.0;
    let p2 = p1 + d;
    if (!cont(p1, p2)) { continue; }
    s += zAt(p2.x, p2.y); ws += 1.0;
  }
  zout[nodeIdx(i, j)] = s / ws;
}

// 3. node normals: per axis the one-sided difference with the smaller depth change
fn side(i: i32, j: i32, di: i32, dj: i32, z: f32) -> vec3f {
  let p = nodePos(i, j, z);
  let zf = zAt(i + di, j + dj); let zb = zAt(i - di, j - dj);
  let okF = cont(vec2i(i, j), vec2i(i + di, j + dj));
  let okB = cont(vec2i(i, j), vec2i(i - di, j - dj));
  if (okF && (!okB || abs(zf - z) <= abs(zb - z))) { return nodePos(i + di, j + dj, zf) - p; }
  if (okB) { return p - nodePos(i - di, j - dj, zb); }
  return vec3f(0.0);
}
@compute @workgroup_size(8, 8)
fn normals(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zin[nodeIdx(i, j)];
  var n = vec3f(0.0, 0.0, 1.0);
  if (z > 0.0) {
    let dx = side(i, j, 1, 0, z);
    let dy = -side(i, j, 0, 1, z); // grid y runs down the screen, view y up
    let c = cross(dx, dy);
    if (dot(c, c) > 0.0) { n = normalize(c); }
  }
  nout[nodeIdx(i, j)] = vec4f(n, 0.0);
}
// 5a. silhouette nodes: walk from the filled node towards the empty one through the band of pixels
//     its init window covered, and stop after the last covered pixel
fn crossing(i: i32, j: i32, d: vec2i) -> vec2f {
  let za = zAt(i, j); let zb = zAt(i + d.x, j + d.y);
  let from_ = select(vec2i(i, j) + d, vec2i(i, j), za > 0.0);
  let dir = select(-d, d, za > 0.0);
  let o = vec2f(from_) * ssm.cell;
  let r = i32(ceil(ssm.cell * 0.5));
  let n = i32(ssm.cell);
  let perp = vec2i(abs(dir.y), abs(dir.x));
  let dims = vec2i(textureDimensions(depthRaw)) - vec2i(1);
  var last = 0.5;
  for (var t = 0; t < n; t++) {
    var hit = false;
    for (var q = -r; q < r; q++) {
      let p = vec2i(o) + dir * t + perp * q;
      if (textureLoad(depthRaw, clamp(p, vec2i(0), dims), 0).r > 0.0) { hit = true; }
    }
    if (hit) { last = f32(t) + 1.0; }
  }
  return o + vec2f(dir) * min(last, ssm.cell - 0.5);
}
@compute @workgroup_size(8, 8)
fn silInit(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  var v = vec4f(0.0);
  let f = zAt(i, j) > 0.0;
  if (i + 1 < i32(ssm.gw) && f != (zAt(i + 1, j) > 0.0)) { v = vec4f(crossing(i, j, vec2i(1, 0)), v.zw); }
  if (j + 1 < i32(ssm.gh) && f != (zAt(i, j + 1) > 0.0)) { v = vec4f(v.xy, crossing(i, j, vec2i(0, 1))); }
  silOut[nodeIdx(i, j)] = v;
}

// 5b. silhouette smoothing: each silhouette node moves towards its two outline neighbours, the
//     silhouette nodes it is joined to in the two cells sharing its edge
fn silAt(c: vec2i, k: u32) -> vec2f {
  let e = edgeSlot(c, k);
  let v = silIn[nodeIdx(e.x, e.y)];
  return select(v.zw, v.xy, e.z == 0);
}
// outline neighbour of edge k inside cell c: across the run of empty corners next to it
fn partner(c: vec2i, k: u32, res: ptr<function, vec2f>) -> bool {
  if (!inGrid(c.x, c.y) || !inGrid(c.x + 1, c.y + 1)) { return false; }
  if (!filledC(c, k + 1u)) {
    for (var m = 1u; m < 4u; m++) { let e = (k + m) & 3u; if (hasCross(c, e)) { *res = silAt(c, e); return true; } }
  } else {
    for (var m = 1u; m < 4u; m++) { let e = (k + 4u - m) & 3u; if (hasCross(c, e)) { *res = silAt(c, e); return true; } }
  }
  return false;
}
fn smoothEdge(i: i32, j: i32, horiz: bool, p: vec2f) -> vec2f {
  // the +x edge of node (i, j) is edge 0 of cell (i, j) and edge 2 of cell (i, j-1);
  // the +y edge is edge 3 of cell (i, j) and edge 1 of cell (i-1, j)
  var a = vec2f(0.0); var b = vec2f(0.0);
  var okA = false; var okB = false;
  if (horiz) { okA = partner(vec2i(i, j), 0u, &a); okB = partner(vec2i(i, j - 1), 2u, &b); }
  else { okA = partner(vec2i(i, j), 3u, &a); okB = partner(vec2i(i - 1, j), 1u, &b); }
  if (!(okA && okB)) { return p; }
  return mix(p, 0.5 * (a + b), ssm.silW);
}
@compute @workgroup_size(8, 8)
fn silSmooth(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  var v = silIn[nodeIdx(i, j)];
  let f = zAt(i, j) > 0.0;
  if (i + 1 < i32(ssm.gw) && f != (zAt(i + 1, j) > 0.0)) { v = vec4f(smoothEdge(i, j, true, v.xy), v.zw); }
  if (j + 1 < i32(ssm.gh) && f != (zAt(i, j + 1) > 0.0)) { v = vec4f(v.xy, smoothEdge(i, j, false, v.zw)); }
  silOut[nodeIdx(i, j)] = v;
}`,ui=`${qs}
${xa}
@group(0) @binding(2) var<storage, read> zin: array<f32>;
@group(0) @binding(3) var<storage, read> nrm: array<vec4f>;
@group(0) @binding(4) var<storage, read> sil: array<vec4f>;
struct MV { @builtin(position) pos: vec4f, @location(0) vz: f32, @location(1) n: vec3f }
const NONE = MV(vec4f(2.0, 2.0, 2.0, 1.0), 0.0, vec3f(0.0));
fn emit(px: vec2f, z: f32, n: vec3f) -> MV { return MV(cam.proj * vec4f(pixPos(px, z), 1.0), z, n); }
// 12 vertices (4 triangles) per cell
@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> MV {
  let cellIdx = vi / 12u;
  let local = vi % 12u;
  let tri = local / 3u;
  let corner = local % 3u;
  let ci = i32(cellIdx % (ssm.gw - 1u));
  let cj = i32(cellIdx / (ssm.gw - 1u));
  let c = vec2i(ci, cj);
  var zq: array<f32, 4>;
  var nf = 0u;
  for (var k = 0u; k < 4u; k++) { let p = c + cornerOf(k); zq[k] = zAt(p.x, p.y); if (zq[k] > 0.0) { nf++; } }
  if (nf == 0u) { return NONE; }

  if (nf == 4u) {
    if (tri >= 2u) { return NONE; }
    // triangle 0: (0,0) (1,0) (0,1); triangle 1: (1,0) (1,1) (0,1)
    var o = array<vec2i, 3>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1));
    if (tri == 1u) { o = array<vec2i, 3>(vec2i(1, 0), vec2i(1, 1), vec2i(0, 1)); }
    var zs = array<f32, 3>(zAt(ci + o[0].x, cj + o[0].y), zAt(ci + o[1].x, cj + o[1].y), zAt(ci + o[2].x, cj + o[2].y));
    let a = ci + o[corner].x; let b = cj + o[corner].y;
    var zc = zs[corner];
    var nn = nrm[nodeIdx(a, b)].xyz;
    if (!(cont(c + o[0], c + o[1]) && cont(c + o[1], c + o[2]) && cont(c + o[2], c + o[0]))) {
      // inner silhouette: a nearer sheet ends over a farther surface. Instead of a crack (the
      // original inserts silhouette nodes here), extend the far surface under the near sheet's edge:
      // nodes joined to the far one keep their depth and normal, the near ones drop to the far node.
      var far = 0u;
      if (zs[1] > zs[far]) { far = 1u; }
      if (zs[2] > zs[far]) { far = 2u; }
      if (corner != far && !cont(c + o[corner], c + o[far])) {
        zc = zs[far];
        nn = nrm[nodeIdx(ci + o[far].x, cj + o[far].y)].xyz;
      }
    }
    return emit(vec2f(f32(a), f32(b)) * ssm.cell, zc, nn);
  }

  // outer silhouette: the cell's marching-squares polygon, fanned from its first point
  if (ssm.sil == 0.0) { return NONE; }
  var far = 0u;
  var broken = false;
  for (var k = 0u; k < 4u; k++) {
    if (zq[k] > zq[far]) { far = k; }
    for (var m = k + 1u; m < 4u; m++) {
      if (zq[k] > 0.0 && zq[m] > 0.0 && !cont(c + cornerOf(k), c + cornerOf(m))) { broken = true; }
    }
  }
  var pts: array<vec2f, 6>;
  var src: array<u32, 6>; // corner whose depth and normal the point takes
  var np = 0u;
  for (var k = 0u; k < 4u; k++) {
    if (zq[k] > 0.0) { pts[np] = vec2f(c + cornerOf(k)) * ssm.cell; src[np] = k; np++; }
    if (hasCross(c, k)) {
      let e = edgeSlot(c, k);
      let v = sil[nodeIdx(e.x, e.y)];
      pts[np] = select(v.zw, v.xy, e.z == 0);
      src[np] = select(k + 1u, k, zq[k] > 0.0) & 3u;
      np++;
    }
  }
  if (tri + 2u >= np) { return NONE; }
  let idx = select(select(tri + 2u, tri + 1u, corner == 1u), 0u, corner == 0u);
  var k = src[idx];
  if (broken && k != far && !cont(c + cornerOf(k), c + cornerOf(far))) { k = far; }
  let p = c + cornerOf(k);
  return emit(pts[idx], zq[k], nrm[nodeIdx(p.x, p.y)].xyz);
}
struct MO { @location(0) depth: f32, @location(1) normal: vec4f }
@fragment fn fsMesh(in: MV) -> MO { return MO(in.vz, vec4f(normalize(in.n), 1.0)); }`,{Fn:pt,If:F,Loop:Ue,int:P,uint:K,float:G,vec2:Xs,vec3:Le,vec4:ze,ivec2:st,uniform:qe,storage:et,textureLoad:ba,select:_,clamp:ya,min:Ce,max:mt,abs:ye,ceil:os,normalize:za,cross:hi,dot:fi,mix:pi,globalId:Be}=vt,mi=class{kernels={};gw=qe(0,"uint");gh=qe(0,"uint");cell=qe(4);jump=qe(0);silW=qe(.5);inner=qe(1);sizeX=qe(1);sizeY=qe(1);focalX=qe(1);focalY=qe(1);constructor(s,e,a,t){const i=this,r=a*t,n=b=>et(s[b],"float",r),v=b=>et(s[b],"vec4",r),f=8,u=b=>b.compute([Math.ceil(a/f),Math.ceil(t/f),1],[f,f,1]),x=b=>{const p=(o,d)=>o.greaterThanEqual(0).and(d.greaterThanEqual(0)).and(o.lessThan(P(i.gw))).and(d.lessThan(P(i.gh))),l=(o,d)=>K(d).mul(i.gw).add(K(o)),h=(o,d)=>_(p(o,d),b.element(_(p(o,d),l(o,d),K(0))),G(0)),m=(o,d,z,w)=>{const T=h(o,d).toVar(),S=h(o.add(z),d.add(w)).toVar(),q=h(o.sub(z),d.sub(w)).toVar(),j=G(1e9).toVar();return F(S.greaterThan(0),()=>{j.assign(Ce(j,ye(S.sub(T))))}),F(q.greaterThan(0),()=>{j.assign(Ce(j,ye(q.sub(T))))}),_(j.lessThan(1e8),j,G(0))};return{inGrid:p,idx:l,zAt:h,cont:(o,d,z,w)=>{const T=h(o,d).toVar(),S=h(z,w).toVar(),q=z.sub(o),j=w.sub(d),B=T.greaterThan(0).and(S.greaterThan(0)).toVar(),M=B.toVar();return F(B,()=>{M.assign(ye(S.sub(T)).lessThanEqual(i.jump.add(mt(m(o,d,q,j),m(z,w,q,j)).mul(1.5))))}),M}}},A=(b,p,l)=>{const h=b.div(i.sizeX).mul(2).sub(1),m=G(1).sub(p.div(i.sizeY).mul(2));return Le(h.mul(l).div(i.focalX),m.mul(l).div(i.focalY),l.negate())},y=(b,p,l)=>A(G(b).mul(i.cell),G(p).mul(i.cell),l),V=(b,p)=>ba(e,ya(st(b,p),st(0,0),st(P(i.sizeX).sub(1),P(i.sizeY).sub(1))),P(0)).r;{const b=n("zA");this.kernels.init=u(pt(()=>{const p=Be.x,l=Be.y;F(p.lessThan(i.gw).and(l.lessThan(i.gh)),()=>{const h=P(G(p).mul(i.cell)),m=P(G(l).mul(i.cell)),g=P(os(i.cell.mul(.5))).toVar(),o=G(1e9).toVar();Ue({start:g.negate(),end:g,type:"int",name:"y"},({y:d})=>{Ue({start:g.negate(),end:g,type:"int",name:"x"},({x:z})=>{const w=V(h.add(z),m.add(d)).toVar();F(w.greaterThan(0),()=>{o.assign(Ce(o,w))})})}),b.element(l.mul(i.gw).add(p)).assign(_(o.lessThan(1e8),o,G(0)))})})())}const c=(b,p,l,h)=>{const m=n(b),g=n(p),o=x(m);return u(pt(()=>{const d=Be.x,z=Be.y;F(d.lessThan(i.gw).and(z.lessThan(i.gh)),()=>{const w=P(d).toVar(),T=P(z).toVar(),S=o.idx(w,T),q=m.element(S).toVar();F(q.lessThanEqual(0),()=>{g.element(S).assign(0)}).Else(()=>{const j=q.mul(6).toVar(),B=G(6).toVar();for(const M of[-1,1]){const C=P(l*M),E=P(h*M),$=w.add(C),W=T.add(E);F(o.cont(w,T,$,W),()=>{j.addAssign(o.zAt($,W).mul(4)),B.addAssign(4);const L=$.add(C),I=W.add(E);F(o.cont($,W,L,I),()=>{j.addAssign(o.zAt(L,I)),B.addAssign(1)})})}g.element(S).assign(j.div(B))})})})())};this.kernels.smoothX=c("zA","zB",1,0),this.kernels.smoothY=c("zB","zA",0,1);{const b=n("zA"),p=v("n"),l=x(b),h=(m,g,o,d,z)=>{const w=y(m,g,z).toVar(),T=m.add(o),S=g.add(d),q=m.sub(o),j=g.sub(d),B=l.zAt(T,S).toVar(),M=l.zAt(q,j).toVar(),C=l.cont(m,g,T,S).toVar(),E=l.cont(m,g,q,j).toVar(),$=Le(0).toVar();return F(C.and(E.not().or(ye(B.sub(z)).lessThanEqual(ye(M.sub(z))))),()=>{$.assign(y(T,S,B).sub(w))}).ElseIf(E,()=>{$.assign(w.sub(y(q,j,M)))}),$};this.kernels.normals=u(pt(()=>{const m=Be.x,g=Be.y;F(m.lessThan(i.gw).and(g.lessThan(i.gh)),()=>{const o=P(m).toVar(),d=P(g).toVar(),z=b.element(l.idx(o,d)).toVar(),w=Le(0,0,1).toVar();F(z.greaterThan(0),()=>{const T=hi(h(o,d,1,0,z).toVar(),h(o,d,0,1,z).negate().toVar()).toVar();F(fi(T,T).greaterThan(0),()=>{w.assign(za(T))})}),p.element(l.idx(o,d)).assign(ze(w,0))})})())}{const b=n("zA"),p=v("silA"),l=x(b),h=(g,o,d,z)=>{const w=l.zAt(g,o).toVar().greaterThan(0),T=_(w,g,g.add(d)),S=_(w,o,o.add(z)),q=_(w,P(d),P(-d)).toVar(),j=_(w,P(z),P(-z)).toVar(),B=G(T).mul(i.cell).toVar(),M=G(S).mul(i.cell).toVar(),C=P(os(i.cell.mul(.5))).toVar(),E=P(i.cell).toVar(),$=ye(j),W=ye(q),L=G(.5).toVar();Ue({start:P(0),end:E,type:"int",name:"t"},({t:D})=>{const le=Lt(!1).toVar();Ue({start:C.negate(),end:C,type:"int",name:"q"},({q:ke})=>{const pe=P(B).add(q.mul(D)).add($.mul(ke)),Ae=P(M).add(j.mul(D)).add(W.mul(ke));F(V(pe,Ae).greaterThan(0),()=>{le.assign(!0)})}),F(le,()=>{L.assign(G(D).add(1))})});const I=Ce(L,i.cell.sub(.5));return Xs(B.add(G(q).mul(I)),M.add(G(j).mul(I)))},m=(g,o,d,z)=>{const w=l.zAt(g,o).toVar(),T=l.zAt(g.add(d),o.add(z)).toVar(),S=w.lessThanEqual(T),q=_(S,w,T),j=_(S,T,w),B=_(S,g,g.add(d)),M=_(S,o,o.add(z)),C=_(S,P(d),P(-d)).toVar(),E=_(S,P(z),P(-z)).toVar(),$=G(B).mul(i.cell).toVar(),W=G(M).mul(i.cell).toVar(),L=P(i.cell).toVar(),I=P(os(i.cell.mul(.5))).toVar(),D=ye(E),le=ye(C),ke=G(0).toVar();Ue({start:I.negate(),end:I,condition:"<=",type:"int",name:"q"},({q:Ae})=>{const J=G(.5).toVar(),we=Lt(!0).toVar();Ue({start:P(1),end:L,type:"int",name:"t"},({t:gt})=>{const ot=V(P($).add(C.mul(gt)).add(D.mul(Ae)),P(W).add(E.mul(gt)).add(le.mul(Ae))).toVar();F(we.and(ot.greaterThan(0)).and(ye(ot.sub(q)).lessThan(ye(ot.sub(j)))),()=>{J.assign(G(gt).add(.5))}).Else(()=>{we.assign(!1)})}),ke.addAssign(J)});const pe=Ce(ke.div(G(I.mul(2).add(1))),i.cell.sub(.5));return Xs($.add(G(C).mul(pe)),W.add(G(E).mul(pe)))};this.kernels.silInit=u(pt(()=>{const g=Be.x,o=Be.y;F(g.lessThan(i.gw).and(o.lessThan(i.gh)),()=>{const d=P(g).toVar(),z=P(o).toVar(),w=ze(0).toVar(),T=l.zAt(d,z).greaterThan(0).toVar();F(d.add(1).lessThan(P(i.gw)).and(T.notEqual(l.zAt(d.add(1),z).greaterThan(0))),()=>{w.assign(ze(h(d,z,1,0),w.zw))}),F(z.add(1).lessThan(P(i.gh)).and(T.notEqual(l.zAt(d,z.add(1)).greaterThan(0))),()=>{w.assign(ze(w.xy,h(d,z,0,1)))}),F(i.inner.notEqual(0).and(T),()=>{F(d.add(1).lessThan(P(i.gw)).and(l.zAt(d.add(1),z).greaterThan(0)).and(l.cont(d,z,d.add(1),z).not()),()=>{w.assign(ze(m(d,z,1,0),w.zw))}),F(z.add(1).lessThan(P(i.gh)).and(l.zAt(d,z.add(1)).greaterThan(0)).and(l.cont(d,z,d,z.add(1)).not()),()=>{w.assign(ze(w.xy,m(d,z,0,1)))})}),p.element(l.idx(d,z)).assign(w)})})())}const k=(b,p)=>{const l=n("zA"),h=v(b),m=v(p),g=x(l),o=[0,1,1,0],d=[0,0,1,1],z=(j,B,M)=>g.zAt(j.add(o[M&3]),B.add(d[M&3])).greaterThan(0),w=(j,B,M)=>z(j,B,M).notEqual(z(j,B,M+1)),T=(j,B,M)=>{const C=[0,1,0,0][M&3],E=[0,0,1,0][M&3],$=[0,1,0,1][M&3],W=h.element(g.idx(j.add(C),B.add(E)));return $===0?W.xy:W.zw},S=(j,B,M)=>{const C=Le(0).toVar();return F(g.inGrid(j,B).and(g.inGrid(j.add(1),B.add(1))),()=>{const E=Lt(!1).toVar();F(z(j,B,M+1).not(),()=>{for(let $=1;$<4;$++){const W=M+$&3;F(E.not().and(w(j,B,W)),()=>{C.assign(Le(T(j,B,W),1)),E.assign(!0)})}}).Else(()=>{for(let $=1;$<4;$++){const W=M+4-$&3;F(E.not().and(w(j,B,W)),()=>{C.assign(Le(T(j,B,W),1)),E.assign(!0)})}})}),C},q=(j,B,M,C)=>{const E=(M?S(j,B,0):S(j,B,3)).toVar(),$=(M?S(j,B.sub(1),2):S(j.sub(1),B,1)).toVar();return _(E.z.greaterThan(0).and($.z.greaterThan(0)),pi(C,E.xy.add($.xy).mul(.5),i.silW),C)};return u(pt(()=>{const j=Be.x,B=Be.y;F(j.lessThan(i.gw).and(B.lessThan(i.gh)),()=>{const M=P(j).toVar(),C=P(B).toVar(),E=h.element(g.idx(M,C)).toVar(),$=g.zAt(M,C).greaterThan(0).toVar();F(M.add(1).lessThan(P(i.gw)).and($.notEqual(g.zAt(M.add(1),C).greaterThan(0))),()=>{E.assign(ze(q(M,C,!0,E.xy),E.zw))}),F(C.add(1).lessThan(P(i.gh)).and($.notEqual(g.zAt(M,C.add(1)).greaterThan(0))),()=>{E.assign(ze(E.xy,q(M,C,!1,E.zw)))}),m.element(g.idx(M,C)).assign(E)})})())};this.kernels.silAB=k("silA","silB"),this.kernels.silBA=k("silB","silA")}};function vi(s,e,a,t,i,r,n){const v=vt,f=a*t,u=et(e.zA,"float",f).toReadOnly(),x=et(e.n,"vec4",f).toReadOnly(),A=et(e.silA,"vec4",f).toReadOnly(),y=et(i.pos,"vec4",i.capacity),V=et(i.nrm,"vec4",i.capacity),c=s,k=(w,T)=>w.greaterThanEqual(0).and(T.greaterThanEqual(0)).and(w.lessThan(P(c.gw))).and(T.lessThan(P(c.gh))),b=(w,T)=>K(T).mul(c.gw).add(K(w)),p=(w,T)=>_(k(w,T),u.element(_(k(w,T),b(w,T),K(0))),G(0)),l=(w,T,S,q)=>{const j=p(w,T).toVar(),B=p(w.add(S),T.add(q)).toVar(),M=p(w.sub(S),T.sub(q)).toVar(),C=G(1e9).toVar();return F(B.greaterThan(0),()=>{C.assign(Ce(C,ye(B.sub(j))))}),F(M.greaterThan(0),()=>{C.assign(Ce(C,ye(M.sub(j))))}),_(C.lessThan(1e8),C,G(0))},h=(w,T,S,q)=>{const j=p(w,T).toVar(),B=p(S,q).toVar(),M=j.greaterThan(0).and(B.greaterThan(0)).toVar();return F(M,()=>{M.assign(ye(B.sub(j)).lessThanEqual(c.jump.add(mt(l(w,T,S.sub(w),q.sub(T)),l(S,q,S.sub(w),q.sub(T))).mul(1.5))))}),M},m=[0,1,1,0],g=[0,0,1,1],o=w=>_(w.equal(1).or(w.equal(2)),P(1),P(0)),d=w=>_(w.greaterThanEqual(2),P(1),P(0)),z=(w,T,S)=>{const q=w.div(c.sizeX).mul(2).sub(1),j=G(1).sub(T.div(c.sizeY).mul(2));return Le(q.mul(S).div(c.focalX),j.mul(S).div(c.focalY),S.negate())};return pt(()=>{const w=v.instanceIndex;F(w.lessThan(n.nVerts),()=>{const T=w.mod(3),S=w.sub(T).add(_(T.equal(0),K(0),_(T.equal(1),K(2),K(1)))).toVar(),q=G(0).toVar(),j=G(0).toVar(),B=G(0).toVar(),M=Le(0).toVar(),C=S.div(12),E=S.mod(12),$=E.div(3).toVar(),W=E.mod(3).toVar(),L=P(C.mod(c.gw.sub(1))).toVar(),I=P(C.div(c.gw.sub(1))).toVar(),D=[0,1,2,3].map(N=>p(L.add(m[N]),I.add(g[N])).toVar()),le=K(0).toVar();for(const N of D)F(N.greaterThan(0),()=>{le.addAssign(1)});const ke=Ce(Ce(D[0],D[1]),Ce(D[2],D[3])).toVar(),pe=mt(mt(D[0],D[1]),mt(D[2],D[3])).toVar(),Ae=ke.add(pe).mul(.5).toVar(),J=[0,1,2,3].map(N=>D[N].lessThan(Ae).toVar()),we=K(0).toVar();F(le.equal(4).and(c.inner.notEqual(0)),()=>{for(let N=0;N<4;N++)F(J[N],()=>{we.addAssign(1)})});const gt=we.equal(2).and(J[0].and(J[2]).or(J[0].not().and(J[2].not()))),ot=Lt(!0).toVar();for(let N=0;N<4;N++){const X=N+1&3;F(J[N].and(J[X].not()).or(J[N].not().and(J[X])).and(h(L.add(m[N]),I.add(g[N]),L.add(m[X]),I.add(g[X]))),()=>{ot.assign(!1)})}F(le.equal(4).and(we.greaterThan(0)).and(we.lessThan(4)).and(gt.not()).and(ot).toVar(),()=>{const N=R=>{const Y=[0,1,2,3,4].map(()=>G(0).toVar()),Q=[0,1,2,3,4].map(()=>G(0).toVar()),ve=[0,1,2,3,4].map(()=>K(0).toVar()),Me=K(0).toVar(),Ke=(Z,ts,ss)=>{for(let $e=0;$e<5;$e++)F(Me.equal($e),()=>{Y[$e].assign(Z),Q[$e].assign(ts),ve[$e].assign(ss)});Me.addAssign(1)},Ps=Z=>R?J[Z&3]:J[Z&3].not();for(let Z=0;Z<4;Z++)F(Ps(Z),()=>{Ke(G(L.add(m[Z])).mul(c.cell),G(I.add(g[Z])).mul(c.cell),K(Z))}),F(J[Z].and(J[Z+1&3].not()).or(J[Z].not().and(J[Z+1&3])),()=>{const ts=[0,1,0,0][Z],ss=[0,0,1,0][Z],$e=A.element(b(L.add(ts),I.add(ss))).toVar(),Cs=Z===0||Z===2?$e.xy:$e.zw;Ke(Cs.x,Cs.y,_(Ps(Z),K(Z),K(Z+1&3)))});return{X:Y,Y:Q,K:ve,np:Me}},X=N(!0),ae=N(!1),xe=X.np.sub(2).toVar(),ie=$.lessThan(xe),Ee=_(ie,$,$.sub(xe)).toVar(),Fe=_(W.equal(0),K(0),_(W.equal(1),Ee.add(1),Ee.add(2))).toVar(),me=R=>{let Y=R[4];for(let Q=3;Q>=0;Q--)Y=_(Fe.equal(Q),R[Q],Y);return Y},ce=_(ie,me(X.K),me(ae.K)).toVar();B.assign(_(ce.equal(0),D[0],_(ce.equal(1),D[1],_(ce.equal(2),D[2],D[3])))),M.assign(x.element(b(L.add(o(ce)),I.add(d(ce)))).xyz),q.assign(_(ie,me(X.X),me(ae.X))),j.assign(_(ie,me(X.Y),me(ae.Y)))}).ElseIf(le.equal(4),()=>{F($.lessThan(2),()=>{const N=$.equal(1),X=[_(N,P(1),P(0)),P(1),P(0)],ae=[P(0),_(N,P(1),P(0)),P(1)],xe=[0,1,2].map(R=>p(L.add(X[R]),I.add(ae[R])).toVar()),ie=(R,Y)=>_(Y.equal(0),R[0],_(Y.equal(1),R[1],R[2])),Ee=ie(X,W).toVar(),Fe=ie(ae,W).toVar(),me=L.add(Ee).toVar(),ce=I.add(Fe).toVar();B.assign(ie(xe,W)),M.assign(x.element(b(me,ce)).xyz),F(h(L.add(X[0]),I.add(ae[0]),L.add(X[1]),I.add(ae[1])).and(h(L.add(X[1]),I.add(ae[1]),L.add(X[2]),I.add(ae[2]))).and(h(L.add(X[2]),I.add(ae[2]),L.add(X[0]),I.add(ae[0]))).not(),()=>{const R=K(0).toVar();F(xe[1].greaterThan(ie(xe,R)),()=>{R.assign(1)}),F(xe[2].greaterThan(ie(xe,R)),()=>{R.assign(2)});const Y=L.add(ie(X,R)).toVar(),Q=I.add(ie(ae,R)).toVar();F(W.notEqual(R).and(h(me,ce,Y,Q).not()),()=>{B.assign(ie(xe,R)),M.assign(x.element(b(Y,Q)).xyz)})}),q.assign(G(me).mul(c.cell)),j.assign(G(ce).mul(c.cell))})}).ElseIf(le.greaterThan(0).and(n.sil.notEqual(0)),()=>{const N=K(0).toVar(),X=v.bool(!1).toVar(),ae=R=>_(R.equal(0),D[0],_(R.equal(1),D[1],_(R.equal(2),D[2],D[3])));for(let R=0;R<4;R++){F(D[R].greaterThan(ae(N)),()=>{N.assign(R)});for(let Y=R+1;Y<4;Y++)F(D[R].greaterThan(0).and(D[Y].greaterThan(0)).and(h(L.add(m[R]),I.add(g[R]),L.add(m[Y]),I.add(g[Y])).not()),()=>{X.assign(!0)})}const xe=[0,1,2,3,4,5].map(()=>G(0).toVar()),ie=[0,1,2,3,4,5].map(()=>G(0).toVar()),Ee=[0,1,2,3,4,5].map(()=>K(0).toVar()),Fe=K(0).toVar(),me=(R,Y,Q)=>{for(let ve=0;ve<6;ve++)F(Fe.equal(ve),()=>{xe[ve].assign(R),ie[ve].assign(Y),Ee[ve].assign(Q)});Fe.addAssign(1)},ce=R=>D[R&3].greaterThan(0);for(let R=0;R<4;R++)F(ce(R),()=>{me(G(L.add(m[R])).mul(c.cell),G(I.add(g[R])).mul(c.cell),K(R))}),F(ce(R).notEqual(ce(R+1)),()=>{const Y=[0,1,0,0][R],Q=[0,0,1,0][R],ve=A.element(b(L.add(Y),I.add(Q))).toVar(),Me=R===0||R===2?ve.xy:ve.zw;me(Me.x,Me.y,_(ce(R),K(R),K(R+1&3)))});F($.add(2).lessThan(Fe),()=>{const R=_(W.equal(0),K(0),_(W.equal(1),$.add(1),$.add(2))).toVar(),Y=ve=>{let Me=ve[5];for(let Ke=4;Ke>=0;Ke--)Me=_(R.equal(Ke),ve[Ke],Me);return Me},Q=Y(Ee).toVar();F(X.and(Q.notEqual(N)).and(h(L.add(o(Q)),I.add(d(Q)),L.add(o(N)),I.add(d(N))).not()),()=>{Q.assign(N)}),B.assign(ae(Q)),M.assign(x.element(b(L.add(o(Q)),I.add(d(Q)))).xyz),q.assign(Y(xe)),j.assign(Y(ie))})}),F(B.lessThanEqual(0),()=>{y.element(w).assign(ze(0)),V.element(w).assign(ze(0,0,1,0))}).Else(()=>{const N=n.proj.mul(ze(z(q,j,B),1)).toVar(),X=N.xy.div(N.w).toVar(),ae=Le(X.x.mul(B).div(c.focalX),X.y.mul(B).div(c.focalY),B.negate());y.element(w).assign(ze(n.invView.mul(ze(ae,1)).xyz,1));const xe=X.x.mul(.5).add(.5).mul(c.sizeX),ie=G(.5).sub(X.y.mul(.5)).mul(c.sizeY),Ee=mt(P(1),P(c.cell.div(3))).toVar(),Fe=st(P(c.sizeX).sub(1),P(c.sizeY).sub(1)),me=st(P(xe),P(ie)).toVar(),ce=G(0).toVar();Ue({start:P(-3),end:P(3),condition:"<=",type:"int",name:"y"},({y:R})=>{Ue({start:P(-3),end:P(3),condition:"<=",type:"int",name:"x"},({x:Y})=>{ce.addAssign(ba(r,ya(me.add(st(Y,R).mul(Ee)),st(0,0),Fe),P(0)).r)})}),V.element(w).assign(ze(za(M),ce.div(49)))})})})().compute(i.capacity,[64])}var Ks=class{device;camBuf;renderer;cellPx720=4;iterations=3;jumpRel=4;silhouette=!0;silIterations=4;silWeight=.5;innerSilhouettes=!0;gw=0;gh=0;uX;uY;pInit;pSmooth;pNormals;pSilInit;pSilSmooth;silA;silB;zA;zB;n;bg;cell=4;tsl;attrs={};constructor(s,e,a){if(this.device=s,this.camBuf=e,this.renderer=a,!s)return;const t=s,i=()=>t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=i(),this.uY=i();const r=t.createShaderModule({label:"ssmCompute",code:di}),n=v=>t.createComputePipeline({label:"ssm."+v,layout:"auto",compute:{module:r,entryPoint:v}});this.pInit=n("init"),this.pSmooth=n("smoothNodes"),this.pNormals=n("normals"),this.pSilInit=n("silInit"),this.pSilSmooth=n("silSmooth")}resize(s,e,a,t){const i=this.device;this.cell=Math.max(2,Math.round(this.cellPx720*e/720)),this.gw=Math.ceil(s/this.cell)+1,this.gh=Math.ceil(e/this.cell)+1;for(const y of[this.zA,this.zB,this.n,this.silA,this.silB])y?.destroy();const r=this.gw*this.gh,n=this.renderer?.backend,v=(y,V)=>{if(!t)return i.createBuffer({size:y,usage:GPUBufferUsage.STORAGE});const c=new qt(new Float32Array(y/4),y/4/r);if(this.attrs[V]=c,!(!i||!n))return n.createStorageAttribute(c),n.get(c).buffer};if(this.zA=v(r*4,"zA"),this.zB=v(r*4,"zB"),this.n=v(r*16,"n"),this.silA=v(r*16,"silA"),this.silB=v(r*16,"silB"),t&&(this.tsl=new mi(this.attrs,t,this.gw,this.gh)),!i||!a)return;const f={binding:0,resource:{buffer:this.camBuf}},u=(y,V)=>i.createBindGroup({layout:y.getBindGroupLayout(0),entries:V}),x=y=>({binding:1,resource:{buffer:y}}),A=(y,V)=>({binding:y,resource:{buffer:V}});this.bg={init:u(this.pInit,[x(this.uX),{binding:2,resource:a.createView()},A(4,this.zA)]),x:u(this.pSmooth,[x(this.uX),A(3,this.zA),A(4,this.zB)]),y:u(this.pSmooth,[x(this.uY),A(3,this.zB),A(4,this.zA)]),normals:u(this.pNormals,[f,x(this.uX),A(3,this.zA),A(5,this.n)]),silInit:u(this.pSilInit,[x(this.uX),{binding:2,resource:a.createView()},A(3,this.zA),A(6,this.silA)]),silAB:u(this.pSilSmooth,[x(this.uX),A(3,this.zA),A(7,this.silA),A(6,this.silB)]),silBA:u(this.pSilSmooth,[x(this.uX),A(3,this.zA),A(7,this.silB),A(6,this.silA)])}}writeParams(s,e,a){if(this.tsl){const i=this.tsl;i.gw.value=this.gw,i.gh.value=this.gh,i.cell.value=this.cell,i.jump.value=this.jumpRel*s,i.silW.value=this.silWeight,i.inner.value=this.innerSilhouettes?1:0,e&&(i.sizeX.value=e[0],i.sizeY.value=e[1]),a&&(i.focalX.value=a[0],i.focalY.value=a[1])}const t=(i,r)=>{const n=new ArrayBuffer(32),v=new Uint32Array(n),f=new Float32Array(n),u=new Int32Array(n);return v[0]=this.gw,v[1]=this.gh,f[2]=this.cell,f[3]=this.jumpRel*s,u[4]=i,u[5]=r,f[6]=this.silhouette?1:0,f[7]=this.silWeight,n};this.device&&(this.device.queue.writeBuffer(this.uX,0,t(1,0)),this.device.queue.writeBuffer(this.uY,0,t(0,1)))}encodeNodes(s,e){const a=this.bg,t=Math.ceil(this.gw/8),i=Math.ceil(this.gh/8),r=s.beginComputePass(e?{timestampWrites:e}:{});r.setPipeline(this.pInit),r.setBindGroup(0,a.init),r.dispatchWorkgroups(t,i),r.setPipeline(this.pSmooth);for(let n=0;n<this.iterations;n++)r.setBindGroup(0,a.x),r.dispatchWorkgroups(t,i),r.setBindGroup(0,a.y),r.dispatchWorkgroups(t,i);if(r.setPipeline(this.pNormals),r.setBindGroup(0,a.normals),r.dispatchWorkgroups(t,i),this.silhouette){r.setPipeline(this.pSilInit),r.setBindGroup(0,a.silInit),r.dispatchWorkgroups(t,i),r.setPipeline(this.pSilSmooth);for(let n=0;n<Math.ceil(this.silIterations/2);n++)r.setBindGroup(0,a.silAB),r.dispatchWorkgroups(t,i),r.setBindGroup(0,a.silBA),r.dispatchWorkgroups(t,i)}r.end()}tslNodes(){const s=this.tsl.kernels,e=[s.init];for(let a=0;a<this.iterations;a++)e.push(s.smoothX,s.smoothY);if(e.push(s.normals),this.silhouette){e.push(s.silInit);for(let a=0;a<Math.ceil(this.silIterations/2);a++)e.push(s.silAB,s.silBA)}return e}},{uniform:yt,vec2:gi,vec3:_t,vec4:ls,float:dt,max:Zt,min:xi,pow:Mt,dot:Kt,exp:bi,mix:es,normalize:ut,reflect:yi,smoothstep:wa,varying:Hs,cos:Js,screenUV:zi,screenSize:Qs,viewportSharedTexture:wi,positionWorld:ki,cameraPosition:Ti,cameraViewMatrix:Zs,cameraWorldMatrix:Ai,positionViewDirection:Vi,sRGBTransferEOTF:Si,sRGBTransferOETF:ji}=vt;function Mi(s,e){const a=Zt(s.y,0),t=es(_t(.8,.86,.92),_t(.22,.42,.78),Mt(a,.6)),i=es(_t(.32,.3,.27),t,wa(-.03,.03,s.y)),r=Zt(Kt(s,e),0);return i.add(_t(1,.95,.85).mul(Mt(r,900).mul(8).add(Mt(r,12).mul(.18))))}var qi=class extends Ma{isFluidWaterMaterial=!0;absorption=yt(new H(11.25,4,2.25));scatter=yt(new H(.03,.16,.24));refraction=yt(.06);sun=yt(new H(.4,.8,.35).normalize());calm=yt(10);sky;constructor(){super({transparent:!0,depthWrite:!1}),this.blending=ua,this.toneMapped=!1}setInputs(s){const e=ut(Hs(s.normalView,"vWaterN")),a=ut(Zs.mul(ls(0,1,0,0)).xyz),t=Kt(e,a),i=Js(this.calm.mul(Math.PI/180)),r=Js(this.calm.mul(Math.PI/360)),n=ut(es(e,a,this.calm.greaterThan(0).select(wa(i,r,t),dt(0)))),v=Hs(s.thickness,"vWaterT"),f=Vi,u=Zt(Kt(n,f),0),x=dt(.02).add(dt(.98).mul(Mt(dt(1).sub(u),5))),A=Ai.mul(ls(n,0)).xyz,y=ut(ki.sub(Ti)),V=(this.sky??Mi)(yi(y,A),this.sun),c=gi(n.x.mul(Qs.y.div(Qs.x)),n.y.negate()).mul(this.refraction).mul(xi(v,1)),k=ji(wi(zi.add(c)).rgb),b=bi(this.absorption.negate().mul(v)),p=k.mul(b).add(this.scatter.mul(dt(1).sub(b))),l=Mt(Zt(Kt(n,ut(ut(Zs.mul(ls(this.sun,0)).xyz).add(f))),0),400).mul(3),h=es(p,V,x).add(l);this.colorNode=Si(h.max(0)),this.opacityNode=dt(1),this.needsUpdate=!0}},Bi=ui.replace("@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> MV","fn vsMesh(vi: u32) -> MV").replace(/struct MO[\s\S]*$/,"")+`
@group(0) @binding(5) var<storage, read_write> outPos: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> outNrm: array<vec4f>;
@group(0) @binding(7) var<uniform> nVerts: vec4u;
@group(0) @binding(8) var thick: texture_2d<f32>;
// water thickness along the view ray at a pixel: the app's thickness pass (sphere chords, summed),
// averaged over 7×7 taps a third of a node cell apart, in place of the app's half-resolution blur
fn thicknessAt(px: vec2f) -> f32 {
  let dims = vec2i(textureDimensions(thick)) - vec2i(1);
  let st = max(1, i32(ssm.cell / 3.0));
  var s = 0.0;
  for (var y = -3; y <= 3; y++) { for (var x = -3; x <= 3; x++) {
    s += textureLoad(thick, clamp(vec2i(px) + st * vec2i(x, y), vec2i(0), dims), 0).r;
  } }
  return s / 49.0;
}
@compute @workgroup_size(64)
fn bake(@builtin(global_invocation_id) g: vec3u) {
  let vi = g.x + g.y * 65535u * 64u;
  if (vi >= nVerts.x) { return; }
  // the grid's y runs down the screen, so its triangles wind clockwise: swap two corners so they
  // face the camera under three.js's default back-face culling
  let corner = vi % 3u;
  let v = vsMesh(vi - corner + select(select(1u, 2u, corner == 1u), 0u, corner == 0u));
  if (v.vz <= 0.0) { outPos[vi] = vec4f(0.0); outNrm[vi] = vec4f(0.0, 0.0, 1.0, 0.0); return; }
  let ndc = v.pos.xy / v.pos.w;
  let pv = vec3f(ndc.x * v.vz / cam.focal.x, ndc.y * v.vz / cam.focal.y, -v.vz);
  outPos[vi] = vec4f((cam.invView * vec4f(pv, 1.0)).xyz, 1.0);
  let px = vec2f((ndc.x * 0.5 + 0.5) * cam.size.x, (0.5 - ndc.y * 0.5) * cam.size.y);
  outNrm[vi] = vec4f(normalize(v.n), thicknessAt(px));
}`,Pi=class extends Ht{renderer;fluid;ssm;radiusRel;thicknessScale=se(1);inputs;lookFn;profiler;device;wgsl;camBuf;camData=new Float32Array(92);pDepth;bgDepth;bgThick;pBake;pThick;thick;nBuf;raw;zbuf;w=0;h=0;verts=0;capacity=0;posAttr;nrmAttr;bgBake;size=new Re;depthTexture=new la(new Float32Array(4),1,1,Tt,Nt);m=new Ye;clearTmp=new it;tslBake;uProj=se(new Ye);uInvView=se(new Ye);uSil=se(1);uNVerts=se(0,"uint");tslPasses;rawRT;thickRT;sprites;tslRaster;constructor(s,e,a={}){const t=a.absorption??[11.25,4,2.25];let i=a.material;if(!i&&a.water!=="physical"){const f=new qi;f.absorption.value.set(t[0],t[1],t[2]),i=f}i??=new ka({color:new it(a.color??16777215),roughness:.04,metalness:0,ior:1.33,transmission:1,thickness:.3,attenuationDistance:1,attenuationColor:new it().setRGB(Math.exp(-t[0]),Math.exp(-t[1]),Math.exp(-t[2])),specularIntensity:1,transparent:!0,depthWrite:!1}),super(new ys,i),this.renderer=s,this.fluid=e,this.radiusRel=a.radiusRel??.6,this.lookFn=a.look,this.frustumCulled=!1;const r=e.tsl?a.passes??"tsl":"wgsl";if(this.wgsl=r!=="tsl",this.wgsl&&!e.wgsl)throw new Error("FluidSurface passes 'wgsl' / 'both' need FluidSimulation.create({ wgslPasses: true })");if(this.tslPasses=this.tslRaster=r!=="wgsl",e.tsl&&(this.sprites=new oi(e.tsl.buffers.attrs.pos,e.count)),!this.wgsl){this.ssm=new Ks(void 0,void 0,s),a.cellPx720&&(this.ssm.cellPx720=a.cellPx720),this.initVertices();return}const n=this.device=e.device;this.camBuf=n.createBuffer({label:"fluidCam",size:368,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.nBuf=n.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.ssm=new Ks(n,this.camBuf,s),a.cellPx720&&(this.ssm.cellPx720=a.cellPx720);const v=n.createShaderModule({label:"fluidParticles",code:ci});this.pDepth=n.createRenderPipeline({label:"fluid.sphereDepth",layout:"auto",vertex:{module:v,entryPoint:"vsParticle"},fragment:{module:v,entryPoint:"fsDepth",targets:[{format:"r32float"}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}}),this.pThick=n.createRenderPipeline({label:"fluid.thickness",layout:"auto",vertex:{module:v,entryPoint:"vsParticle"},fragment:{module:v,entryPoint:"fsThickness",targets:[{format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}}]}}),this.bgThick=n.createBindGroup({layout:this.pThick.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:e.sim.buffers.pos}}]}),this.bgDepth=n.createBindGroup({layout:this.pDepth.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:e.sim.buffers.pos}}]}),this.pBake=n.createComputePipeline({label:"fluid.bake",layout:"auto",compute:{module:n.createShaderModule({label:"fluidBake",code:Bi}),entryPoint:"bake"}}),this.initVertices()}initVertices(){this.renderer.getDrawingBufferSize(this.size);const s=Math.max(2,Math.round(this.ssm.cellPx720*this.size.y/720));this.allocVertices(Math.ceil((this.size.x/s+2)*(this.size.y/s+2)*12*1.5))}resize(s,e){const a=this.device,t=this.renderer.backend;this.w=s,this.h=e,this.zbuf?.destroy(),this.thickRT?.dispose(),this.thickRT=new Jt(s,e,{type:js,format:Tt,depthBuffer:!1,magFilter:Pt,minFilter:Pt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.thickRT),this.wgsl&&(this.thick=t.get(this.thickRT.texture).texture),this.rawRT?.dispose(),this.rawRT=new Jt(s,e,{type:Nt,format:Tt,depthBuffer:!0,depthTexture:new ca(s,e,Nt),magFilter:Pt,minFilter:Pt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.rawRT),this.wgsl&&(this.raw=t.get(this.rawRT.texture).texture,this.zbuf=a.createTexture({size:[s,e],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT})),this.ssm.resize(s,e,this.raw,this.rawRT.texture),this.depthTexture=this.rawRT.texture,this.onResize?.(),this.verts=(this.ssm.gw-1)*(this.ssm.gh-1)*12,this.verts>this.capacity&&this.allocVertices(Math.ceil(this.verts*1.25)),this.geometry.setDrawRange(0,this.verts),this.bgBake=void 0,this.tslBake=void 0}allocVertices(s){if(this.capacity=s,this.tslBake=void 0,this.posAttr=new qt(s,4),this.nrmAttr=new qt(s,4),this.wgsl){const r=this.renderer.backend;r.createStorageAttribute(this.posAttr),r.createStorageAttribute(this.nrmAttr)}const e=new ys;e.setAttribute("position",this.posAttr),this.geometry.dispose(),this.geometry=e;const a=Bt(this.posAttr,"vec4",s).toReadOnly().element(vs),t=Bt(this.nrmAttr,"vec4",s).toReadOnly().element(vs),i=oe(t.w);this.inputs={thickness:i.mul(this.thicknessScale),thicknessRaw:i,normalView:rt(t.x,t.y,t.z),positionTank:rt(a.x,a.y,a.z)},this.applyNodes()}applyNodes(){const s=this.material;s.positionNode=this.inputs.positionTank,s.normalNode=this.inputs.normalView,("thicknessNode"in s||s.isMeshPhysicalNodeMaterial)&&(s.thicknessNode=this.inputs.thickness),s.isFluidWaterMaterial&&s.setInputs(this.inputs),this.lookFn?.(this.inputs,s),s.needsUpdate=!0}look(s){return this.lookFn=s,this.applyNodes(),this}setMaterial(s,e){return this.material=s,this.lookFn=e,this.applyNodes(),this}setColorDepth(s,e=[4.5,1.6,.9]){const a=1/Math.max(s,.001);return this.setAbsorption(e[0]*a,e[1]*a,e[2]*a)}setAbsorption(s,e,a){if(this.material.isFluidWaterMaterial)return this.material.absorption.value.set(s,e,a),this;const t=this.material;return t.attenuationColor?.setRGB(Math.exp(-s),Math.exp(-e),Math.exp(-a)),t.attenuationDistance!==void 0&&(t.attenuationDistance=1),this}gpuBuffer(s){return this.renderer.backend.get(s).buffer}onResize;cameras=null;runsPasses(s){return this.cameras?this.cameras.includes(s):s.parent?.type!=="CubeCamera"}onBeforeRender=(s,e,a)=>{this.runsPasses(a)&&this.update(a)};update(s){this.renderer.getDrawingBufferSize(this.size);const e=Math.max(1,Math.floor(this.size.x)),a=Math.max(1,Math.floor(this.size.y));(e!==this.w||a!==this.h)&&this.resize(e,a);const t=this.parent;this.m.multiplyMatrices(s.matrixWorldInverse,t?t.matrixWorld:new Ye);const i=this.m.elements,r=s.projectionMatrix.clone();if(s.coordinateSystem!==2001){const c=r.elements;for(const k of[0,1,2,3])c[k*4+2]=.5*c[k*4+2]+.5*c[k*4+3]}const n=this.m.clone().invert(),v=this.radiusRel*this.fluid.spacing;this.ssm.writeParams(v,[e,a],[r.elements[0],r.elements[5]]);const f=this.device;let u;if(this.wgsl){const c=this.camData;if(c.set(i,0),c.set(r.elements,16),c.set(n.elements,32),c.set([n.elements[12],n.elements[13],n.elements[14]],48),c[51]=v,c[59]=1,c.set([e,a],64),c.set([r.elements[0],r.elements[5]],66),c[79]=.3,f.queue.writeBuffer(this.camBuf,0,c),f.queue.writeBuffer(this.nBuf,0,new Uint32Array([this.verts,0,0,0])),!this.bgBake){const k=(p,l)=>({binding:p,resource:{buffer:l}}),b=this.ssm;this.bgBake=f.createBindGroup({layout:this.pBake.getBindGroupLayout(0),entries:[k(0,this.camBuf),k(1,b.uX),k(2,b.zA),k(3,b.n),k(4,b.silA),k(5,this.gpuBuffer(this.posAttr)),k(6,this.gpuBuffer(this.nrmAttr)),k(7,this.nBuf),{binding:8,resource:this.thick.createView()}]})}}const x=this.profiler;if(this.tslRaster&&this.sprites){const c=this.sprites;c.view.value.copy(this.m),c.proj.value.copy(r),c.radius.value=v;const k=this.renderer,b=k.getRenderTarget(),p=k.autoClear,l=k.getClearAlpha();k.getClearColor(this.clearTmp),k.setClearColor(0,0),k.autoClear=!0,k.setRenderTarget(this.rawRT),k.render(c.depthScene,Vs),k.setRenderTarget(this.thickRT),k.render(c.thickScene,Vs),k.setRenderTarget(b),k.autoClear=p,k.setClearColor(this.clearTmp,l)}else{u=f.createCommandEncoder({label:"fluid.surface"});const c=x?.slot("surface.depth"),k=u.beginRenderPass({...c?{timestampWrites:c}:{},colorAttachments:[{view:this.raw.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:this.zbuf.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:1}});k.setPipeline(this.pDepth),k.setBindGroup(0,this.bgDepth),k.draw(6,this.fluid.count),k.end();const b=u.beginRenderPass({colorAttachments:[{view:this.thick.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});b.setPipeline(this.pThick),b.setBindGroup(0,this.bgThick),b.draw(6,this.fluid.count),b.end()}if(this.tslPasses&&this.ssm.tsl){u&&f.queue.submit([u.finish()]),this.tslBake||(this.tslBake=vi(this.ssm.tsl,this.ssm.attrs,this.ssm.gw,this.ssm.gh,{pos:this.posAttr,nrm:this.nrmAttr,capacity:this.capacity},this.thickRT.texture,{proj:this.uProj,invView:this.uInvView,sil:this.uSil,nVerts:this.uNVerts})),this.uProj.value.copy(r),this.uInvView.value.copy(n),this.uSil.value=this.ssm.silhouette?1:0,this.uNVerts.value=this.verts,this.renderer.compute([...this.ssm.tslNodes(),this.tslBake]);return}u??=f.createCommandEncoder({label:"fluid.surface.nodes"}),this.ssm.encodeNodes(u,x?.slot("surface.nodes"));const A=x?.slot("surface.bake"),y=u.beginComputePass({label:"fluid.bake",...A?{timestampWrites:A}:{}});y.setPipeline(this.pBake),y.setBindGroup(0,this.bgBake);const V=Math.ceil(this.verts/64);y.dispatchWorkgroups(Math.min(V,65535),Math.ceil(V/65535)),y.end(),f.queue.submit([u.finish()])}},Ci=class extends da{inputs;constructor(s,e,a=.6){const t=new ia({transparent:!0,depthWrite:!1,blending:Is}),i=s.count,r=a*s.spacing,n=Bt(s.positions,"vec4",i).toReadOnly().element(gs),v=Bt(s.foam,"float",i).toReadOnly().element(gs),f=rt(n.x,n.y,n.z),u=Ta.mul(at(Aa,1)).xyz;t.positionNode=f.add(u.sub(f).normalize().mul(1.5*r));const x=Ss(e.depthTexture,oa);e.onResize=()=>{x.value=e.depthTexture};const A=ra.mul(at(f,1)).z.negate(),y=x.r,V=y.greaterThan(0).select(oe(1).sub(Ot(r,4*r,A.sub(r).sub(y))),oe(1));t.scaleNode=oe(r*2.2*2);const c=Ot(.2,.7,v).mul(oe(1).sub(Ot(.8,.95,n.w))).mul(n.w.greaterThanEqual(.3).select(1,0)),k=na().sub(.5).mul(2),b=k.dot(k),p=oe(1).sub(b).max(0).pow(2);super(t),this.inputs={amount:c,foamRaw:v,density:n.w,visibility:V,falloff:p,positionTank:f},this.look(),this.count=i,this.frustumCulled=!1,this.renderOrder=1}look(s){const e=this.material,a=this.inputs;return e.blending=Is,e.colorNode=at(.95,.97,1,1),e.opacityNode=a.amount.mul(a.falloff).mul(a.visibility).mul(.35),s?.(a,e),e.needsUpdate=!0,this}},Ri=class extends da{color;opacity;size;sun;constructor(s,e,a=.6,t=.3){const i={color:se(new H(.84,.91,1)),opacity:se(1),size:se(.45),sun:se(new H(.4,.8,.35).normalize())},r=new ia({transparent:!0,depthWrite:!1,blending:ua}),n=s.count,v=a*s.spacing,f=Bt(s.positions,"vec4",n).toReadOnly().element(gs),u=rt(f.x,f.y,f.z),x=f.w.lessThan(t);r.positionNode=u,r.scaleNode=x.select(i.size.mul(2*v),oe(0));const A=Ss(e.depthTexture,oa),y=e.onResize;e.onResize=()=>{y?.(),A.value=e.depthTexture};const V=ra.mul(at(u,1)).z.negate(),c=oe(.2).add(Va(f.w.div(t),0,1).mul(.4)),k=na().sub(.5).mul(2),b=k.dot(k),p=Sa.mul(at(i.sun,0)).xyz.normalize();r.colorNode=ja(()=>{Rs(b.greaterThan(1),()=>{Es()});const l=A.r;Rs(l.greaterThan(0).and(V.greaterThan(l.sub(v))),()=>{Es()});const h=rt(k.x,k.y,qa(oe(1).sub(b))),m=oe(.75).add(Ba(h.dot(p),0).mul(.25));return at(i.color.mul(m),1)})(),r.opacityNode=c.mul(oe(1).sub(b.mul(b))).mul(i.opacity),super(r),this.color=i.color,this.opacity=i.opacity,this.size=i.size,this.sun=i.sun,this.count=n,this.frustumCulled=!1,this.renderOrder=1}},Bs=`
struct Cau {
  L: vec3f, radius: f32,
  u: vec3f, sMax: f32,
  v: vec3f, sRange: f32,
  o: vec2f, ext: vec2f,       // light-map rectangle in (a, b)
  box: vec3f, spray: f32,
  lsize: vec2f, cell: f32, jump: f32, // light-map size in texels, node spacing in texels, depth jump (in s)
  nodes: vec2u, dir: vec2i,   // node grid size, smoothing direction
  fsize: vec2f, eta: f32, splat: f32, // floor-map size in texels, refraction ratio, splat σ in texels
}
@group(0) @binding(0) var<uniform> cau: Cau;
fn nodeIdx(i: i32, j: i32) -> u32 { return u32(j) * cau.nodes.x + u32(i); }
fn inGrid(i: i32, j: i32) -> bool { return i >= 0 && j >= 0 && i < i32(cau.nodes.x) && j < i32(cau.nodes.y); }
// (a, b) of node (i, j)
fn nodeAB(i: i32, j: i32) -> vec2f { return cau.o + vec2f(f32(i), f32(j)) * cau.cell / cau.lsize * cau.ext; }
fn world(ab: vec2f, s: f32) -> vec3f { return ab.x * cau.u + ab.y * cau.v + s * cau.L; }
// where the unrefracted light ray through (a, b) meets the floor y = 0
fn straightFloor(ab: vec2f) -> vec2f {
  let s0 = -(ab.x * cau.u.y + ab.y * cau.v.y) / cau.L.y;
  return world(ab, s0).xz;
}
const EMPTY = -1e9;
// where a ray that reaches the floor plane at f (travelling along t, t.y < 0) really lands, unfolded:
// back up to the last wall plane it crossed (the first it met)
fn fold(f: vec2f, t: vec3f) -> vec2f {
  let sx = select(0.0, f.x / t.x, f.x < 0.0 && t.x < 0.0);
  let sz = select(0.0, f.y / t.z, f.y < 0.0 && t.z < 0.0);
  let s = max(sx, sz);
  if (s <= 0.0) { return f; }
  let q = vec3f(f.x, 0.0, f.y) - s * t;
  if (sx >= sz) { return vec2f(-q.y, q.z); }
  return vec2f(q.x, -q.y);
}
fn foldStraight(f: vec2f) -> vec2f { return fold(f, -cau.L); }
`,Ei=`${Bs}
@group(0) @binding(1) var<storage, read> particles: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) s: f32 }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  if (q.w < cau.spray) { return V(vec4f(2.0, 2.0, 2.0, 1.0), uv, 0.0); }
  let ab = vec2f(dot(q.xyz, cau.u), dot(q.xyz, cau.v)) + uv * cau.radius;
  let t = (ab - cau.o) / cau.ext;
  return V(vec4f(t.x * 2.0 - 1.0, 1.0 - t.y * 2.0, 0.5, 1.0), uv, dot(q.xyz, cau.L));
}
@fragment fn fs(in: V) -> @builtin(frag_depth) f32 {
  let d2 = dot(in.uv, in.uv);
  if (d2 > 1.0) { discard; }
  let s = in.s + cau.radius * sqrt(1.0 - d2);
  return clamp((cau.sMax - s) / cau.sRange, 0.0, 1.0);
}`,Fi=`${Bs}
@group(0) @binding(1) var ldepth: texture_depth_2d;
@group(0) @binding(2) var<storage, read> zin: array<f32>;
@group(0) @binding(3) var<storage, read_write> zout: array<f32>;
@group(0) @binding(4) var<storage, read_write> hits: array<vec4f>;
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return EMPTY; } return zin[nodeIdx(i, j)]; }
fn joined(a: f32, b: f32) -> bool { return a > EMPTY && b > EMPTY && abs(a - b) < cau.jump; }

// highest surface (smallest depth) in the node's footprint
@compute @workgroup_size(8, 8)
fn init(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let c = vec2i(vec2f(g.xy) * cau.cell);
  let r = i32(ceil(cau.cell * 0.5));
  let dims = vec2i(cau.lsize) - vec2i(1);
  var d = 1.0;
  for (var y = -r; y < r; y++) { for (var x = -r; x < r; x++) {
    d = min(d, textureLoad(ldepth, clamp(c + vec2i(x, y), vec2i(0), dims), 0));
  }}
  zout[nodeIdx(i32(g.x), i32(g.y))] = select(cau.sMax - d * cau.sRange, EMPTY, d >= 1.0);
}

// binomial (1 4 6 4 1) pass along cau.dir, stopping at depth jumps
@compute @workgroup_size(8, 8)
fn smoothNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zAt(i, j);
  if (z <= EMPTY) { zout[nodeIdx(i, j)] = EMPTY; return; }
  var s = 6.0 * z; var w = 6.0;
  for (var sg = -1; sg <= 1; sg += 2) {
    let d = cau.dir * sg;
    let z1 = zAt(i + d.x, j + d.y);
    if (!joined(z, z1)) { continue; }
    s += 4.0 * z1; w += 4.0;
    let z2 = zAt(i + 2 * d.x, j + 2 * d.y);
    if (!joined(z1, z2)) { continue; }
    s += z2; w += 1.0;
  }
  zout[nodeIdx(i, j)] = s / w;
}

// refracted floor hit (xy) and straight floor hit (zw) per node
fn side(i: i32, j: i32, di: i32, dj: i32, z: f32) -> vec3f {
  let p = world(nodeAB(i, j), z);
  let zf = zAt(i + di, j + dj); let zb = zAt(i - di, j - dj);
  if (joined(z, zf) && joined(z, zb)) { return 0.5 * (world(nodeAB(i + di, j + dj), zf) - world(nodeAB(i - di, j - dj), zb)); }
  if (joined(z, zf)) { return world(nodeAB(i + di, j + dj), zf) - p; }
  if (joined(z, zb)) { return p - world(nodeAB(i - di, j - dj), zb); }
  return vec3f(0.0);
}
@compute @workgroup_size(8, 8)
fn refractNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let ab = nodeAB(i, j);
  let o = straightFloor(ab);
  let z = zAt(i, j);
  var f = o;
  // light that reaches the water through a glass wall facing the light (the light-view "surface" is
  // then the water's side face at that wall) passes straight: the flat glass interface is ignored
  let pw = world(ab, z);
  let m = 4.0 * cau.radius;
  let throughWall = (cau.L.x > 0.0 && pw.x > cau.box.x - m) || (cau.L.x < 0.0 && pw.x < m)
                 || (cau.L.z > 0.0 && pw.z > cau.box.z - m) || (cau.L.z < 0.0 && pw.z < m);
  if (z > EMPTY && !throughWall) {
    let p = pw;
    let da = side(i, j, 1, 0, z);
    let db = side(i, j, 0, 1, z);
    var n = cau.L;
    let c = cross(da, db);
    if (dot(c, c) > 1e-12) { n = normalize(c); if (dot(n, cau.L) < 0.0) { n = -n; } }
    var t = refract(-cau.L, n, cau.eta);
    if (dot(t, t) < 1e-6 || t.y > -1e-3) { t = -cau.L; }
    if (p.y > 0.0) { f = fold((p + t * (-p.y / t.y)).xz, t); }
    else { f = foldStraight(o); }
  } else { f = foldStraight(o); }
  hits[nodeIdx(i, j)] = vec4f(f, o);
}`,$i=`${Bs}
@group(0) @binding(1) var<storage, read> zs: array<f32>;
@group(0) @binding(2) var<storage, read> hits: array<vec4f>;
fn toClip(xz: vec2f) -> vec4f { let t = (xz + cau.box.y) / (cau.box.xz + cau.box.y); return vec4f(t.x * 2.0 - 1.0, 1.0 - t.y * 2.0, 0.0, 1.0); }
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return EMPTY; } return zs[nodeIdx(i, j)]; }

struct M { @builtin(position) pos: vec4f, @location(0) old: vec2f, @location(1) nw: vec2f }
// caustic mesh: two triangles per grid cell, no index buffer
@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> M {
  let tri = vi / 3u; let corner = vi % 3u; let cellIdx = tri / 2u;
  let ci = i32(cellIdx % (cau.nodes.x - 1u)); let cj = i32(cellIdx / (cau.nodes.x - 1u));
  var o = array<vec2i, 3>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1));
  if (tri % 2u == 1u) { o = array<vec2i, 3>(vec2i(1, 0), vec2i(1, 1), vec2i(0, 1)); }
  let z0 = zAt(ci + o[0].x, cj + o[0].y); let z1 = zAt(ci + o[1].x, cj + o[1].y); let z2 = zAt(ci + o[2].x, cj + o[2].y);
  // all water and connected: refracted; otherwise (no water, edges, jumps) the light passes straight
  let water = z0 > EMPTY && z1 > EMPTY && z2 > EMPTY
    && abs(z0 - z1) < cau.jump && abs(z1 - z2) < cau.jump && abs(z2 - z0) < cau.jump;
  let h = hits[nodeIdx(ci + o[corner].x, cj + o[corner].y)];
  let nw = select(foldStraight(h.zw), h.xy, water);
  return M(toClip(nw), h.zw, nw);
}
@fragment fn fsMesh(in: M) -> @location(0) vec4f {
  let a0 = abs(determinant(mat2x2f(dpdx(in.old), dpdy(in.old))));
  let a1 = abs(determinant(mat2x2f(dpdx(in.nw), dpdy(in.nw))));
  return vec4f(min(a0 / max(a1, 1e-12), 12.0), 0.0, 0.0, 0.0);
}

// photon splats: one Gaussian per node at its (refracted) floor hit
struct S { @builtin(position) pos: vec4f, @location(0) d: vec2f, @location(1) e: f32, @location(2) sigma: f32 }
// where node (i, j)'s light lands (map coordinates)
fn land(i: i32, j: i32) -> vec2f { let h = hits[nodeIdx(i, j)]; return select(foldStraight(h.zw), h.xy, zAt(i, j) > EMPTY); }
@vertex fn vsSplat(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> S {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let k = corners[vi];
  let i = i32(ii % cau.nodes.x); let j = i32(ii / cau.nodes.x);
  let h = hits[ii];
  let p = land(i, j);
  // energy: the node's cell on the floor in floor-map texels² (light 1 per unit area)
  let ex = select(hits[nodeIdx(i - 1, j)].zw, hits[nodeIdx(i + 1, j)].zw, i + 1 < i32(cau.nodes.x));
  let ey = select(hits[nodeIdx(i, j - 1)].zw, hits[nodeIdx(i, j + 1)].zw, j + 1 < i32(cau.nodes.y));
  let px = cau.fsize / (cau.box.xz + cau.box.y); // map texels per metre
  let cellArea = abs(determinant(mat2x2f((ex - h.zw) * px, (ey - h.zw) * px)));
  // adaptive width: σ follows the spacing of the neighbours' landing points relative to straight light,
  // so focused light stays sharp and light spread over a wall at a grazing angle stays smooth
  let i1 = select(i - 1, i + 1, i + 1 < i32(cau.nodes.x)); let j1 = select(j - 1, j + 1, j + 1 < i32(cau.nodes.y));
  let landArea = abs(determinant(mat2x2f((land(i1, j) - p) * px, (land(i, j1) - p) * px)));
  let sigma = cau.splat * clamp(sqrt(landArea / max(cellArea, 1e-6)), 0.5, 2.5);
  let r = 3.0 * sigma; // quad half-size in texels
  let c = toClip(p);
  return S(vec4f(c.xy + k * r / cau.fsize * 2.0, 0.0, 1.0), k * r, cellArea, sigma);
}
@fragment fn fsSplat(in: S) -> @location(0) vec4f {
  let s2 = in.sigma * in.sigma;
  let w = exp(-dot(in.d, in.d) / (2.0 * s2)) / (6.2831853 * s2);
  return vec4f(in.e * w, 0.0, 0.0, 0.0);
}`,{Fn:cs,If:be,Loop:ea,int:Te,uint:ds,float:Pe,vec2:zt,vec3:us,vec4:Ii,ivec2:hs,uniform:ge,storage:ta,textureLoad:_i,select:wt,clamp:Gi,min:Oi,abs:Li,ceil:Di,normalize:Ni,cross:Wi,dot:fs,refract:Ui,globalId:ht}=vt,Qe=-1e9,Yi=class{kernels={};L=ge(new H);u=ge(new H);v=ge(new H);box=ge(new H);o=ge(new Re);ext=ge(new Re);lsize=ge(new Re);radius=ge(0);sMax=ge(0);sRange=ge(0);cell=ge(4);jump=ge(0);eta=ge(1/1.33);nx=ge(0,"uint");ny=ge(0,"uint");constructor(s,e,a){const t=this,i=a[0]*a[1],r=c=>ta(s[c],"float",i),n=8,v=c=>c.compute([Math.ceil(a[0]/n),Math.ceil(a[1]/n),1],[n,n,1]),f=c=>{const k=(h,m)=>h.greaterThanEqual(0).and(m.greaterThanEqual(0)).and(h.lessThan(Te(t.nx))).and(m.lessThan(Te(t.ny))),b=(h,m)=>ds(m).mul(t.nx).add(ds(h));return{inGrid:k,idx:b,zAt:(h,m)=>wt(k(h,m),c.element(wt(k(h,m),b(h,m),ds(0))),Pe(Qe)),joined:(h,m)=>h.greaterThan(Qe).and(m.greaterThan(Qe)).and(Li(h.sub(m)).lessThan(t.jump))}},u=(c,k)=>t.o.add(zt(Pe(c),Pe(k)).mul(t.cell).div(t.lsize).mul(t.ext)),x=(c,k)=>t.u.mul(c.x).add(t.v.mul(c.y)).add(t.L.mul(k)),A=(c,k)=>{const b=wt(c.x.lessThan(0).and(k.x.lessThan(0)),c.x.div(k.x),Pe(0)).toVar(),p=wt(c.y.lessThan(0).and(k.z.lessThan(0)),c.y.div(k.z),Pe(0)).toVar(),l=b.max(p).toVar(),h=zt(c).toVar();return be(l.greaterThan(0),()=>{const m=us(c.x,0,c.y).sub(k.mul(l)).toVar();be(b.greaterThanEqual(p),()=>{h.assign(zt(m.y.negate(),m.z))}).Else(()=>{h.assign(zt(m.x,m.y.negate()))})}),h},y=c=>{const k=c.x.mul(t.u.y).add(c.y.mul(t.v.y)).negate().div(t.L.y);return x(c,k).xz};{const c=r("zA");this.kernels.init=v(cs(()=>{const k=ht.x,b=ht.y;be(k.lessThan(t.nx).and(b.lessThan(t.ny)),()=>{const p=Te(Pe(k).mul(t.cell)),l=Te(Pe(b).mul(t.cell)),h=Te(Di(t.cell.mul(.5))).toVar(),m=Te(t.lsize.x).sub(1),g=Te(t.lsize.y).sub(1),o=Pe(1).toVar();ea({start:h.negate(),end:h,type:"int",name:"y"},({y:d})=>{ea({start:h.negate(),end:h,type:"int",name:"x"},({x:z})=>{const w=Gi(hs(p.add(z),l.add(d)),hs(0,0),hs(m,g));o.assign(Oi(o,_i(e,w,Te(0)).x))})}),c.element(b.mul(t.nx).add(k)).assign(wt(o.greaterThanEqual(1),Pe(Qe),t.sMax.sub(o.mul(t.sRange))))})})())}const V=(c,k,b,p)=>{const l=r(c),h=r(k),m=f(l);return v(cs(()=>{const g=ht.x,o=ht.y;be(g.lessThan(t.nx).and(o.lessThan(t.ny)),()=>{const d=Te(g).toVar(),z=Te(o).toVar(),w=m.zAt(d,z).toVar();be(w.lessThanEqual(Qe),()=>{h.element(m.idx(d,z)).assign(Qe)}).Else(()=>{const T=w.mul(6).toVar(),S=Pe(6).toVar();for(const q of[-1,1]){const j=b*q,B=p*q,M=m.zAt(d.add(j),z.add(B)).toVar();be(m.joined(w,M),()=>{T.addAssign(M.mul(4)),S.addAssign(4);const C=m.zAt(d.add(2*j),z.add(2*B)).toVar();be(m.joined(M,C),()=>{T.addAssign(C),S.addAssign(1)})})}h.element(m.idx(d,z)).assign(T.div(S))})})})())};this.kernels.smoothX=V("zA","zB",1,0),this.kernels.smoothY=V("zB","zA",0,1);{const c=r("zA"),k=ta(s.hits,"vec4",i),b=f(c),p=(l,h,m,g,o)=>{const d=x(u(l,h),o).toVar(),z=l.add(m),w=h.add(g),T=l.sub(m),S=h.sub(g),q=b.zAt(z,w).toVar(),j=b.zAt(T,S).toVar(),B=b.joined(o,q).toVar(),M=b.joined(o,j).toVar(),C=us(0).toVar();return be(B.and(M),()=>{C.assign(x(u(z,w),q).sub(x(u(T,S),j)).mul(.5))}).ElseIf(B,()=>{C.assign(x(u(z,w),q).sub(d))}).ElseIf(M,()=>{C.assign(d.sub(x(u(T,S),j)))}),C};this.kernels.refract=v(cs(()=>{const l=ht.x,h=ht.y;be(l.lessThan(t.nx).and(h.lessThan(t.ny)),()=>{const m=Te(l).toVar(),g=Te(h).toVar(),o=u(m,g).toVar(),d=y(o).toVar(),z=b.zAt(m,g).toVar(),w=zt(d).toVar(),T=x(o,z).toVar(),S=t.radius.mul(4),q=t.L.x.greaterThan(0).and(T.x.greaterThan(t.box.x.sub(S))).or(t.L.x.lessThan(0).and(T.x.lessThan(S))).or(t.L.z.greaterThan(0).and(T.z.greaterThan(t.box.z.sub(S)))).or(t.L.z.lessThan(0).and(T.z.lessThan(S)));be(z.greaterThan(Qe).and(q.not()),()=>{const j=p(m,g,1,0,z),B=p(m,g,0,1,z),M=us(t.L).toVar(),C=Wi(j,B).toVar();be(fs(C,C).greaterThan(1e-12),()=>{M.assign(Ni(C)),be(fs(M,t.L).lessThan(0),()=>{M.assign(M.negate())})});const E=Ui(t.L.negate(),M,t.eta).toVar();be(fs(E,E).lessThan(1e-6).or(E.y.greaterThan(-.001)),()=>{E.assign(t.L.negate())}),be(T.y.greaterThan(0),()=>{w.assign(A(T.add(E.mul(T.y.negate().div(E.y))).xz,E))}).Else(()=>{w.assign(A(d,t.L.negate()))})}).Else(()=>{w.assign(A(d,t.L.negate()))}),k.element(b.idx(m,g)).assign(Ii(w,d))})})())}}},ps=(s,e)=>s[0]*e[0]+s[1]*e[1]+s[2]*e[2],sa=(s,e)=>[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],aa=s=>{const e=Math.hypot(...s);return[s[0]/e,s[1]/e,s[2]/e]},Xi=class{device;sim;renderer;lightWidth=512;cellPx=4;iterations=3;floorRes=256;splatRel=.6;map;mapRT;scenes;tslRaster=!0;clearTmp=new it;fsize;lsize;nodes;depth;uX;uY;zA;zB;hits;pDepth;pMesh;pSplat;pInit;pSmooth;pRefract;bg={};tsl;tslPasses=!0;depthRT;L;u;v;o;ext;sMax;sRange;constructor(s,e,a,t,i){this.device=s,this.sim=e,this.renderer=t;const r=s,n=e.box,v=new URLSearchParams(location.search);v.has("cc")&&(this.cellPx=Number(v.get("cc"))),v.has("ci")&&(this.iterations=Number(v.get("ci"))),v.has("cw")&&(this.lightWidth=Number(v.get("cw"))),this.box=n,this.frame(a),this.lsize=[this.lightWidth,Math.round(this.lightWidth*this.ext[1]/this.ext[0])],this.nodes=[Math.ceil(this.lsize[0]/this.cellPx)+1,Math.ceil(this.lsize[1]/this.cellPx)+1],this.fsize=[Math.round((n[0]+n[1])*this.floorRes),Math.round((n[2]+n[1])*this.floorRes)];const f=s?t?.backend:void 0;if(t){const o=new ca(this.lsize[0],this.lsize[1],Nt);this.depthRT=new Jt(this.lsize[0],this.lsize[1],{depthTexture:o,depthBuffer:!0}),t.initRenderTarget(this.depthRT),f&&(this.depth=f.get(o).texture)}else this.depth=r.createTexture({label:"cauDepth",size:this.lsize,format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});t?(this.mapRT=new Jt(this.fsize[0],this.fsize[1],{type:js,format:Tt,depthBuffer:!1,magFilter:bs,minFilter:bs,generateMipmaps:!1}),t.initRenderTarget(this.mapRT),f&&(this.map=f.get(this.mapRT.texture).texture)):this.map=r.createTexture({label:"causticMap",size:this.fsize,format:"r16float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});const u=this.nodes[0]*this.nodes[1],x={},A=(o,d)=>{if(!t)return r.createBuffer({size:o,usage:GPUBufferUsage.STORAGE});const z=new qt(new Float32Array(o/4),o/4/u);if(x[d]=z,!!f)return f.createStorageAttribute(z),f.get(z).buffer};if(this.zA=A(u*4,"zA"),this.zB=A(u*4,"zB"),this.hits=A(u*16,"hits"),this.depthRT&&(this.tsl=new Yi(x,this.depthRT.depthTexture,this.nodes),i&&(this.scenes=new li(i,e.n,x.zA,x.hits,this.nodes))),!s){this.tslPasses=this.tslRaster=!0;return}const y=()=>r.createBuffer({size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=y(),this.uY=y();const V=r.createShaderModule({label:"cauDepth",code:Ei});this.pDepth=r.createRenderPipeline({label:"cauDepth",layout:"auto",vertex:{module:V,entryPoint:"vs"},fragment:{module:V,entryPoint:"fs",targets:[]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}});const c=r.createShaderModule({label:"cauNodes",code:Fi}),k=o=>r.createComputePipeline({label:"cau."+o,layout:"auto",compute:{module:c,entryPoint:o}});this.pInit=k("init"),this.pSmooth=k("smoothNodes"),this.pRefract=k("refractNodes");const b=r.createShaderModule({label:"cauMap",code:$i}),p={format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}},l=(o,d)=>r.createRenderPipeline({label:"cau."+o,layout:"auto",vertex:{module:b,entryPoint:o},fragment:{module:b,entryPoint:d,targets:[p]},primitive:{cullMode:"none"}});this.pMesh=l("vsMesh","fsMesh"),this.pSplat=l("vsSplat","fsSplat");const h=(o,d)=>r.createBindGroup({layout:o.getBindGroupLayout(0),entries:d}),m=o=>({binding:0,resource:{buffer:o}}),g=(o,d)=>({binding:o,resource:{buffer:d}});this.bg.depth=h(this.pDepth,[m(this.uX),g(1,e.buffers.pos)]),this.bg.init=h(this.pInit,[m(this.uX),{binding:1,resource:this.depth.createView()},g(3,this.zA)]),this.bg.x=h(this.pSmooth,[m(this.uX),g(2,this.zA),g(3,this.zB)]),this.bg.y=h(this.pSmooth,[m(this.uY),g(2,this.zB),g(3,this.zA)]),this.bg.refract=h(this.pRefract,[m(this.uX),g(2,this.zA),g(4,this.hits)]),this.bg.mesh=h(this.pMesh,[m(this.uX),g(1,this.zA),g(2,this.hits)]),this.bg.splat=h(this.pSplat,[m(this.uX),g(1,this.zA),g(2,this.hits)])}box;flip=[0,0];frame(s){const e=this.box;this.flip=[s[0]<0?1:0,s[2]<0?1:0];const a=[Math.max(Math.abs(s[0]),.001),s[1],Math.max(Math.abs(s[2]),.001)];this.L=aa(a),this.u=aa(sa([0,1,0],this.L)),this.v=sa(this.L,this.u);const t=[];for(const f of[0,e[0]])for(const u of[0,e[1]])for(const x of[0,e[2]])t.push([f,u,x]);const i=t.map(f=>ps(f,this.u)),r=t.map(f=>ps(f,this.v)),n=t.map(f=>ps(f,this.L)),v=.05;if(this.o=[Math.min(...i)-v,Math.min(...r)-v],this.ext=[Math.max(...i)-this.o[0]+v,Math.max(...r)-this.o[1]+v],this.sMax=Math.max(...n)+v,this.sRange=this.sMax-Math.min(...n)+v,this.lsize){const f=this.lsize[1]/this.lsize[0];if(this.ext[1]/this.ext[0]<f){const u=this.ext[0]*f;this.o[1]-=(u-this.ext[1])/2,this.ext[1]=u}else{const u=this.ext[1]/f;this.o[0]-=(u-this.ext[0])/2,this.ext[0]=u}}}setLight(s){return!(s[1]>.001)||(s[0]<0||s[2]<0)&&!(this.tslRaster&&this.scenes)?!1:(this.frame(s),!0)}writeParams(s,e){const a=(t,i)=>{const r=new ArrayBuffer(128),n=new Float32Array(r),v=new Uint32Array(r),f=new Int32Array(r);n.set(this.L,0),n[3]=s,n.set(this.u,4),n[7]=this.sMax,n.set(this.v,8),n[11]=this.sRange,n.set(this.o,12),n.set(this.ext,14),n.set(this.sim.box,16),n[19]=e,n.set(this.lsize,20),n[22]=this.cellPx,n[23]=4*s,v[24]=this.nodes[0],v[25]=this.nodes[1],f[26]=t,f[27]=i;const u=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);return n.set(this.fsize,28),n[30]=.7518796992481203,n[31]=this.splatRel*u,r};if(this.tsl){const t=this.tsl;t.L.value.fromArray(this.L),t.u.value.fromArray(this.u),t.v.value.fromArray(this.v),t.box.value.fromArray(this.sim.box),t.o.value.fromArray(this.o),t.ext.value.fromArray(this.ext),t.lsize.value.fromArray(this.lsize),t.radius.value=s,t.sMax.value=this.sMax,t.sRange.value=this.sRange,t.cell.value=this.cellPx,t.jump.value=4*s,t.nx.value=this.nodes[0],t.ny.value=this.nodes[1]}if(this.scenes){const t=this.scenes;for(const r of["L","u","v","o","ext","fsize"])t[r].value.fromArray(this[r]);t.box.value.fromArray(this.sim.box);const i=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);this.scenes.flip.value.fromArray(this.flip),Object.assign(this.scenes.radius,{value:s}),Object.assign(this.scenes.sMax,{value:this.sMax}),Object.assign(this.scenes.sRange,{value:this.sRange}),Object.assign(this.scenes.spray,{value:e}),Object.assign(this.scenes.splat,{value:this.splatRel*i}),Object.assign(this.scenes.nx,{value:this.nodes[0]}),Object.assign(this.scenes.ny,{value:this.nodes[1]})}this.device&&(this.device.queue.writeBuffer(this.uX,0,a(1,0)),this.device.queue.writeBuffer(this.uY,0,a(0,1)))}encode(s,e,a,t){const i=this.renderer,r=this.tslRaster?this.scenes:void 0,n=()=>s??=this.device.createCommandEncoder({label:"fluid.caustics"}),v=()=>{s&&(this.device.queue.submit([s.finish()]),s=void 0)},f=(x,A)=>{v();const y=i.getRenderTarget(),V=i.autoClear,c=i.getClearAlpha();i.getClearColor(this.clearTmp),i.setClearColor(0,0),i.autoClear=!0,i.setRenderTarget(x),i.render(A,Vs),i.setRenderTarget(y),i.autoClear=V,i.setClearColor(this.clearTmp,c)};if(r)f(this.depthRT,r.depthScene);else{const x=n().beginRenderPass({...t?{timestampWrites:t}:{},colorAttachments:[],depthStencilAttachment:{view:this.depth.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});x.setPipeline(this.pDepth),x.setBindGroup(0,this.bg.depth),x.draw(6,this.sim.n),x.end()}if(this.tsl&&this.tslPasses){v();const x=this.tsl.kernels,A=[x.init];for(let y=0;y<this.iterations;y++)A.push(x.smoothX,x.smoothY);A.push(x.refract),i.compute(A)}else this.encodeNodes(n(),a);if(r)return f(this.mapRT,e===2?r.splatScene:r.meshScene),s;const u=n().beginRenderPass({colorAttachments:[{view:this.map.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});return e===2?(u.setPipeline(this.pSplat),u.setBindGroup(0,this.bg.splat),u.draw(6,this.nodes[0]*this.nodes[1])):(u.setPipeline(this.pMesh),u.setBindGroup(0,this.bg.mesh),u.draw((this.nodes[0]-1)*(this.nodes[1]-1)*6)),u.end(),s}encodeNodes(s,e){const a=Math.ceil(this.nodes[0]/8),t=Math.ceil(this.nodes[1]/8),i=s.beginComputePass(e?{timestampWrites:e}:{});i.setPipeline(this.pInit),i.setBindGroup(0,this.bg.init),i.dispatchWorkgroups(a,t),i.setPipeline(this.pSmooth);for(let r=0;r<this.iterations;r++)i.setBindGroup(0,this.bg.x),i.dispatchWorkgroups(a,t),i.setBindGroup(0,this.bg.y),i.dispatchWorkgroups(a,t);i.setPipeline(this.pRefract),i.setBindGroup(0,this.bg.refract),i.dispatchWorkgroups(a,t),i.end()}},Ki=class{renderer;fluid;caustics;map;strength=se(1);calm=se(0);enabled=!0;profiler;toTank=se(new Ye);light=[0,1,0];usable=!0;warned=!1;follow;flip=se(new Re);target;mode=2;constructor(s,e,a=[.4,.8,.35]){this.renderer=s,this.fluid=e,this.caustics=new Xi(e.wgsl?e.device:void 0,e.sim,a,e.tsl?s:void 0,e.tsl?.buffers.attrs.pos),this.setLightDirection(a);const[t,i]=this.caustics.fsize;if(this.caustics.mapRT)this.map=this.caustics.mapRT.texture;else{const r=new la(new Uint16Array(t*i),t,i,Tt,js);r.magFilter=r.minFilter=bs,r.needsUpdate=!0,this.map=r}}setLightDirection(s){const e=Array.isArray(s)?s:[s.x,s.y,s.z],a=Math.hypot(...e)||1,t=[e[0]/a,e[1]/a,e[2]/a];return t[0]===this.light[0]&&t[1]===this.light[1]&&t[2]===this.light[2]&&this.usable?!0:(this.usable=this.caustics.setLight(t),this.usable?(this.light=[this.caustics.flip[0]?-t[0]:t[0],t[1],this.caustics.flip[1]?-t[2]:t[2]],this.flip.value.set(this.caustics.flip[0],this.caustics.flip[1]),!0):(this.warned||console.warn(`FluidCaustics: light direction (${t.map(i=>i.toFixed(2)).join(", ")}) unsupported (light from below${this.fluid.wgsl?", or mirrored on the WGSL passes":""}); caustics off`),this.warned=!0,!1))}followLight(s){return this.follow=s??void 0,this}tankPosition(s){return this.toTank.mul(at(s,1)).xyz}mapPosition(s){const e=this.fluid.sim.box,a=this.tankPosition(s);return rt(Gt(a.x,oe(e[0]).sub(a.x),this.flip.x),a.y,Gt(a.z,oe(e[2]).sub(a.z),this.flip.y))}insideNode(s){const e=this.fluid.sim.box,a=this.tankPosition(s);return a.x.greaterThan(0).and(a.z.greaterThan(0)).and(a.x.lessThan(e[0])).and(a.z.lessThan(e[2])).and(a.y.lessThan(.05)).select(1,0)}factor(s,e="floor"){const a=this.fluid.sim.box,t=this.mapPosition(s),i=a[1],r=this.light;let n,v,f;e==="floor"?(n=kt(t.x,t.z),v=t.x.greaterThan(0).and(t.z.greaterThan(0)).and(t.x.lessThan(a[0])).and(t.z.lessThan(a[2])).and(t.y.lessThan(.05)),f=1):(n=e==="wallX0"?kt(t.y.negate(),t.z.max(.025)):kt(t.x.max(.025),t.y.negate()),v=t.y.greaterThan(0).and(t.y.lessThan(i)).and(e==="wallX0"?t.x.lessThan(.05):t.z.lessThan(.05)),f=r[1]/Math.max(e==="wallX0"?r[0]:r[2],.05));const u=n.add(i).div(kt(a[0]+i,a[2]+i)),x=Ss(this.map,u).r.mul(f).sub(1),A=oe(1).add(x.mul(Ot(this.calm.mul(.5),this.calm.max(1e-4),x.abs())));return v.select(Gt(oe(1),A,this.strength),oe(1))}update(s=this.fluid.frame){if(s&&(s.updateWorldMatrix(!0,!1),this.toTank.value.copy(s.matrixWorld).invert()),this.follow){const a=this.follow;a.updateWorldMatrix(!0,!1);const t=new H().setFromMatrixPosition(a.matrixWorld);a.target&&(a.target.updateWorldMatrix(!0,!1),t.sub(new H().setFromMatrixPosition(a.target.matrixWorld))),s&&t.transformDirection(this.toTank.value),this.setLightDirection(t)}if(!this.enabled||!this.usable){this.strength.value=0;return}if(this.strength.value=1,!this.target&&!this.caustics.mapRT&&(this.renderer.initTexture(this.map),this.target=this.renderer.backend.get(this.map).texture,!this.target))return;this.caustics.writeParams(.6*this.fluid.spacing,.3);let e=this.caustics.encode(void 0,this.mode,this.profiler?.slot("caustics.nodes"),this.profiler?.slot("caustics.depth"));this.caustics.mapRT||(e??=this.fluid.device.createCommandEncoder({label:"fluid.caustics.copy"}),e.copyTextureToTexture({texture:this.caustics.map},{texture:this.target},this.caustics.fsize)),e&&this.fluid.device.queue.submit([e.finish()])}};const Hi={count:32768,R:1,wall:.14,floorY:.32,rimY:.72,fill:.25,colorDepth:.16,jet:{radius:.07,length:.25,speed:3.2},stone:15195339,sprayAlbedo:[.84,.91,1],sprayLight:.3};async function Zi({renderer:s,scene:e,garden:a,light:t,hemi:i}){if(!await Ds.isSupported(s))return null;const r=Hi,n=await Ds.create(s,{count:r.count,shape:{cylinder:{radius:r.R,height:1.6,depth:r.fill}}}),v=n.centeredFrame();v.position.set(0,r.floorY,0),v.userData.noBake=!0,e.add(v);const f=n.addJet({position:n.center,direction:[0,1,0],...r.jet}),u=new Ki(s,n).followLight(t),x=new Fs({color:r.stone,roughness:.6}),A=[[r.R+r.wall,0],[r.R+r.wall,r.rimY],[r.R,r.rimY],[r.R,r.floorY]].map(([o,d])=>new Re(o,d)),y=new Ht(new Ia(A,96),x);y.castShadow=y.receiveShadow=!0;const V=new Fs({roughness:.7});V.colorNode=rt(new it(9411214)).mul(u.factor(Pa,"floor"));const c=new Ht(new _a(r.R+.01,96),V);c.rotation.x=-Math.PI/2,c.position.y=r.floorY+.001,c.receiveShadow=!0;const k=new xs;k.add(y,c),k.userData.noBake=!0,e.add(k);const b=new Pi(s,n).setColorDepth(r.colorDepth);n.frame.add(b);const p=new Ci(n,b);n.frame.add(p);const l=new Ri(n,b);n.frame.add(l);const h=new it,m=new it,g=new H(...r.sprayAlbedo);return a.poolProbe.exclude.push(v),a.poolProbe.dirty(),{fluid:n,water:b,foam:p,spray:l,caustics:u,tank:v,basin:k,jet:f,update(o){n.step(Math.min(o,1/30)),u.update(),h.copy(t.color).multiplyScalar(t.intensity),i&&h.add(m.copy(i.color).multiplyScalar(i.intensity)),l.color.value.set(h.r,h.g,h.b).multiply(g).multiplyScalar(r.sprayLight),l.sun.value.subVectors(t.position,t.target.position).normalize()}}}export{Hi as FOUNTAIN,Zi as buildFountain};
