// WebGL renderer. The same blob shapes are painted into three offscreen 2D canvases:
// colour, height and palette mask. A fragment shader turns height into normals and lights it:
// diffuse, glossy specular, cavity shading between ridges and shadows marched towards the light.
// Ported from the plain-JS app unchanged. Canvases are made on mount, never at import,
// because the page shell is prerendered without a DOM.
import type { Scene } from "./scene";
import { soft } from "./soft";
import { PALETTE } from "./tubes";

const V = PALETTE.view;

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision highp float;
  uniform sampler2D uCol, uH, uPal; uniform vec2 uRes; uniform float uHS;
  float H(vec2 q){ return texture2D(uH, q / uRes).r * uHS; }
  float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
  void main(){
    vec2 q = gl_FragCoord.xy;
    vec2 uv = q / uRes;
    vec4 col = texture2D(uCol, uv);
    vec4 pal = texture2D(uPal, uv);
    vec3 L = normalize(vec3(-1.0, 1.0, 1.25));
    // height and normal
    float h = H(q);
    float d = 1.5;
    vec3 N = normalize(vec3(-(H(q + vec2(d, 0.)) - H(q - vec2(d, 0.))) / (2. * d), -(H(q + vec2(0., d)) - H(q - vec2(0., d))) / (2. * d), 1.0));
    // shadow: march towards the light and see if paint rises above the ray
    float sh = 0.0;
    vec2 dir = normalize(L.xy);
    float slope = L.z / length(L.xy);
    for (int i = 1; i <= 14; i++) {
      float t = float(i) * 1.6 * uHS / 18.0;
      float above = H(q + dir * t) - (h + t * slope);
      sh = max(sh, clamp(above / (uHS * 0.12), 0.0, 1.0) * (1.0 - float(i) / 16.0));
    }
    // cavities: lower than the neighbourhood means less light reaches it
    float avg = 0.0;
    for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; avg += H(q + vec2(cos(a), sin(a)) * 4.0); }
    avg /= 8.0;
    float ao = clamp(1.0 - max(avg - h, 0.0) / (uHS * 0.18), 0.55, 1.0);

    // the paper under the palette, with a little tooth
    vec3 paper = lin(vec3(0.553, 0.541, 0.518)) * (0.97 + 0.05 * hash(floor(q / 2.0)));
    paper *= 1.0 - 0.32 * pal.g;                 // palette shadow
    // clear acrylic: a faint lift, plus bright cut edges facing the light
    float m = pal.r;
    vec2 g = vec2(texture2D(uPal, (q + vec2(1.5, 0.)) / uRes).r - texture2D(uPal, (q - vec2(1.5, 0.)) / uRes).r,
                  texture2D(uPal, (q + vec2(0., 1.5)) / uRes).r - texture2D(uPal, (q - vec2(0., 1.5)) / uRes).r);
    float edge = length(g);
    float facing = clamp(dot(normalize(-g + 1e-5), normalize(L.xy)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 base = mix(paper, paper * 1.08 + 0.012, m);
    base += edge * (0.25 + 0.55 * facing);
    base *= 1.0 - 0.45 * sh * (1.0 - col.a);     // paint shadows on the plastic

    // paint
    vec3 c = lin(col.rgb / max(col.a, 1e-4));
    float diff = (max(dot(N, L), 0.0) * 0.85 + 0.28) / (L.z * 0.85 + 0.28); // flat paint shows its true colour
    vec3 Hv = normalize(L + vec3(0., 0., 1.));
    float nh = max(dot(N, Hv), 0.0);
    float spec = pow(nh, 90.0) * 0.55 + pow(nh, 14.0) * 0.06;
    float fres = pow(1.0 - N.z, 3.0) * 0.25;
    vec3 paint = c * diff * ao * (1.0 - 0.5 * sh) + vec3(spec + fres * (0.5 + 0.5 * N.y));
    vec3 outc = mix(base, paint, col.a);
    gl_FragColor = vec4(pow(outc, vec3(1.0 / 2.2)), 1.0);
  }`;

type Pt = [number, number];
const grey = (v: number) => `rgb(${v},${v},${v})`;
function poly(pts: Pt[]) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
function line(pts: Pt[]) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  return p;
}

export type Renderer = {
  draw(scene: Scene, size: { w: number; h: number; dpr: number }): void;
  destroy(): void;
  readonly canvas: HTMLCanvasElement;
};

/** Puts a WebGL canvas into el. Throws if the browser has no WebGL. */
export function mountRenderer(el: HTMLElement): Renderer {
  let scale = 1;
  const tex: Record<string, WebGLTexture> = {};
  const off = {
    col: document.createElement("canvas"),
    h: document.createElement("canvas"),
    pal: document.createElement("canvas"),
    tmp: document.createElement("canvas"),
  };

  const cv = document.createElement("canvas");
  el.prepend(cv);
  const ctx = cv.getContext("webgl", {
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!ctx) {
    cv.remove();
    throw new Error("WebGL is off");
  }
  const gl = ctx;

  function compile(type: number, src: string) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  function prep(c: HTMLCanvasElement, w: number, h: number) {
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    x.setTransform(scale, 0, 0, scale, -V.x * scale, -V.y * scale);
    return x;
  }

  function paintMaps(scene: Scene, w: number, h: number) {
    const cx = prep(off.col, w, h),
      hx = prep(off.h, w, h),
      px = prep(off.pal, w, h);
    hx.fillStyle = "#000";
    hx.fillRect(V.x, V.y, V.w, V.h);
    // palette mask (red) and its shadow (green)
    const plate = new Path2D(PALETTE.outline);
    const ho = PALETTE.hole;
    plate.ellipse(ho.cx, ho.cy, ho.rx, ho.ry, 0, 0, Math.PI * 2);
    px.globalCompositeOperation = "lighter";
    soft(px, 7 * scale, "#00ff00", () => {
      px.translate(4, 7);
      px.fill(plate, "evenodd");
    });
    soft(px, 0.8 * scale, "#ff0000", () => px.fill(plate, "evenodd"));

    scene.blobs.forEach((b) => {
      const p = poly(b.outline);
      // colour
      cx.fillStyle = b.colour;
      cx.fill(p);
      if (b.streaks.length) {
        cx.save();
        cx.clip(p);
        cx.lineCap = "round";
        b.streaks.forEach((s) => {
          cx.lineWidth = s.width;
          soft(cx, 0.8 * scale, s.colour, () => cx.stroke(line(s.pts)));
        });
        cx.restore();
      }
      // height, built on a scratch canvas and trimmed to the outline
      const tx = prep(off.tmp, w, h);
      tx.clearRect(V.x, V.y, V.w, V.h);
      tx.globalCompositeOperation = "lighter";
      if (b.flat) {
        soft(tx, 1.6 * scale, grey(115), () => tx.fill(p));
        tx.lineWidth = 3.2;
        soft(tx, 1.2 * scale, grey(70), () => tx.stroke(p)); // paint pushed up at the knife edge
      } else {
        soft(tx, 5 * scale, grey(150), () => tx.fill(p));
        soft(tx, 2.2 * scale, grey(70), () => tx.fill(p));
      }
      tx.save();
      tx.lineCap = "round";
      tx.lineWidth = b.flat ? 1.5 : 1.8;
      b.ridges.forEach((r) =>
        soft(tx, 0.7 * scale, grey(b.flat ? 40 : 34), () => tx.stroke(line(r))),
      );
      tx.restore();
      tx.globalCompositeOperation = "destination-in";
      tx.fillStyle = "#fff";
      tx.fill(p);
      hx.save();
      hx.setTransform(1, 0, 0, 1, 0, 0);
      hx.globalCompositeOperation = "lighten";
      hx.drawImage(off.tmp, 0, 0);
      hx.restore();
    });
  }

  function upload(name: string, canvas: HTMLCanvasElement, unit: number) {
    if (!tex[name]) tex[name] = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  return {
    canvas: cv,
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cv.remove();
    },
    draw(scene, { w, h, dpr }) {
      const W = Math.round(w * dpr),
        Hh = Math.round(h * dpr);
      cv.width = W;
      cv.height = Hh;
      scale = W / V.w;
      paintMaps(scene, W, Hh);
      upload("col", off.col, 0);
      upload("h", off.h, 1);
      upload("pal", off.pal, 2);
      gl.viewport(0, 0, W, Hh);
      gl.uniform1i(gl.getUniformLocation(prog, "uCol"), 0);
      gl.uniform1i(gl.getUniformLocation(prog, "uH"), 1);
      gl.uniform1i(gl.getUniformLocation(prog, "uPal"), 2);
      gl.uniform2f(gl.getUniformLocation(prog, "uRes"), W, Hh);
      gl.uniform1f(gl.getUniformLocation(prog, "uHS"), 9 * scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
