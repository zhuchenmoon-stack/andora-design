// 日志智能体 → 语音球 · 326:522 and 319:7146 share the same authored Figma shader.
(() => {
  'use strict';
  const wave = document.querySelector('#voice-wave');
  const canvas = wave.firstElementChild;
  const params = { edgeFade: 0.14000000059604645, speed: 1, idleOpacity: 0.9200000166893005, activity: 1, barPitch: 5.5, maxHeight: 32, color: { r: 1, g: 1, b: 1, a: 1 }, barWidth: 1.5, style: 2, minHeight: 5 };

function setup(device, frame) {
    var wgsl = `diagnostic(off,derivative_uniformity);
struct Uniforms {
  u0: vec4f,    // widthPt, heightPt, renderScale, timeSec
  u1: vec4f,    // style (0=ChatGPT rolling, 1=centered, 2=Doubao pills), activity, barWidthPt, barPitchPt
  u2: vec4f,    // maxHeightPt, idleDotOpacity, edgeFade, minHeightPt
  color: vec4f, // straight RGBA bar color
};
@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

fn sq(v: f32) -> f32 {
  return v * v;
}

fn hash11(p: f32) -> f32 {
  return fract(sin(p * 127.1 + 311.7) * 43758.5453123);
}

fn smoothNoise1D(x: f32) -> f32 {
  let i = floor(x);
  let f = fract(x);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), u);
}

fn evalSpeechEnvelope(s: f32) -> f32 {
  let phraseGate = smoothstep(0.32, 0.68, 0.5 + 0.5 * sin(s * 0.21 + 1.15) * cos(s * 0.095 - 0.4));
  let syl1 = pow(max(0.5 + 0.5 * sin(s * 1.18 + 0.4), 0.0), 2.1);
  let syl2 = pow(max(0.5 + 0.5 * sin(s * 2.05 - 0.9), 0.0), 2.4);
  let grain = 0.45 + 0.55 * smoothNoise1D(s * 1.45);
  let raw = phraseGate * (0.18 + 0.82 * clamp(syl1 * 0.68 + syl2 * 0.48, 0.0, 1.0)) * grain;
  return clamp(raw, 0.0, 1.0);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let sizePt = uniforms.u0.xy;
  let rScale = max(uniforms.u0.z, 0.25);
  let t = uniforms.u0.w;
  let style = uniforms.u1.x;
  let activity = clamp(uniforms.u1.y, 0.0, 1.5);
  let barW = clamp(uniforms.u1.z, 1.2, 5.0);
  let pitch = max(uniforms.u1.w, barW + 1.5);
  let maxBarH = clamp(uniforms.u2.x, barW, max(sizePt.y - 2.0, barW));
  let idleDotOpacity = clamp(uniforms.u2.y, 0.05, 1.0);
  let edgeFadeWidth = clamp(uniforms.u2.z, 0.02, 0.40);
  let minBarH = clamp(uniforms.u2.w, barW, maxBarH);

  let pt = uv * sizePt;
  let xCentered = pt.x - 0.5 * sizePt.x;
  let yCentered = pt.y - 0.5 * sizePt.y;

  let barIndex = floor(xCentered / pitch + 0.5);
  let barCenterX = barIndex * pitch;
  let barXNorm = clamp(barCenterX / max(sizePt.x, 1.0) + 0.5, 0.0, 1.0);

  let edgeMask = smoothstep(0.0, edgeFadeWidth, barXNorm) * smoothstep(1.0, 1.0 - edgeFadeWidth, barXNorm);
  let insideBounds = step(barW * 0.5 + 0.5, barCenterX + 0.5 * sizePt.x) * step(barCenterX + 0.5 * sizePt.x, sizePt.x - barW * 0.5 - 0.5);

  var barH = barW;
  var barOpacity = 1.0;

  if (style < 0.5) {
    // Mode 0: ChatGPT-style live rolling dictation timeline
    let scrollCoord = barIndex + t * 7.2;
    let speech = evalSpeechEnvelope(scrollCoord);
    let centerFocus = 0.55 + 0.45 * exp(-sq((barXNorm - 0.56) / 0.34));
    let amp = clamp(speech * centerFocus * activity, 0.0, 1.0);
    let shapedAmp = smoothstep(0.08, 0.95, amp);
    barH = mix(barW, maxBarH, shapedAmp);
    barOpacity = mix(idleDotOpacity, 1.0, smoothstep(0.05, 0.42, shapedAmp));
  } else if (style < 1.5) {
    // Mode 1: Minimalist centered symmetric voice pulse
    let dist = abs(barXNorm - 0.5);
    let win = exp(-sq(dist / 0.16));
    let osc1 = 0.5 + 0.5 * sin(dist * 26.0 - t * 5.2);
    let osc2 = 0.5 + 0.5 * cos(dist * 14.0 + t * 3.6 + 0.8);
    let cadence = 0.48 + 0.52 * (0.5 + 0.5 * sin(t * 3.1) * cos(t * 1.65 + 0.7));
    let micro = 0.62 + 0.38 * smoothNoise1D(abs(barIndex) * 0.9 + t * 4.5);
    let amp = clamp(win * (0.20 + 0.80 * osc1 * (0.55 + 0.45 * osc2)) * cadence * micro * activity, 0.0, 1.0);
    let shapedAmp = smoothstep(0.08, 0.95, amp);
    barH = mix(barW, maxBarH, shapedAmp);
    barOpacity = mix(idleDotOpacity, 1.0, smoothstep(0.05, 0.42, shapedAmp));
  } else {
    // Mode 2: Doubao-style crisp uniform white pill array with tapered outer tips & subtle live speech ripples
    let tipTaper = smoothstep(0.0, edgeFadeWidth * 0.85, barXNorm) * smoothstep(1.0, 1.0 - edgeFadeWidth * 0.85, barXNorm);
    // Gentle voice wave pulsing organically above the uniform pill baseline
    let wave1 = 0.5 + 0.5 * sin(barIndex * 0.52 - t * 4.8);
    let wave2 = 0.5 + 0.5 * cos(barIndex * 0.88 + t * 3.5 + 1.1);
    let speechBurst = evalSpeechEnvelope(barIndex * 0.75 + t * 5.8);
    let centerWeight = 0.35 + 0.65 * exp(-sq((barXNorm - 0.5) / 0.36));
    let pulse = clamp((speechBurst * 0.72 + wave1 * wave2 * 0.38) * centerWeight * activity, 0.0, 1.0);

    // Base uniform pill height (e.g. 8pt) gently tapering toward barW at the far left/right tips
    let baseH = mix(barW * 1.25, minBarH, tipTaper);
    barH = mix(baseH, maxBarH, smoothstep(0.18, 0.95, pulse) * tipTaper);
    // Crisp high-visibility white pills across the full row, fading softly only at the left/right tips
    barOpacity = mix(idleDotOpacity, 1.0, clamp(0.65 + 0.35 * pulse, 0.0, 1.0));
  }

  let r = barW * 0.5;
  let halfStem = max(barH * 0.5 - r, 0.0);
  let dx = pt.x - (barCenterX + 0.5 * sizePt.x);
  let dy = yCentered - clamp(yCentered, -halfStem, halfStem);
  let sdf = length(vec2f(dx, dy)) - r;

  let aa = 0.65 / rScale;
  let shapeMask = (1.0 - smoothstep(-aa, aa, sdf)) * insideBounds;

  let outA = clamp(shapeMask * barOpacity * edgeMask * uniforms.color.a, 0.0, 1.0);
  return vec4f(uniforms.color.rgb * outA, outA);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniforms = device.createBuffer({
        size: 64,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
function render(device, frame) {
    var params = frame.params || {};
    var col = params.color || {};
    function ch(c, k, fb) {
        var v = Number(c[k]);
        return Number.isFinite(v) ? v : fb;
    }
    var rScale = Math.max(Number(frame.renderScale) || 1, 0.25);
    var widthPt = frame.output.width / rScale;
    var heightPt = frame.output.height / rScale;
    var speed = Number.isFinite(Number(params.speed)) ? Number(params.speed) : 1;
    var timeSec = Number(frame.time) * 0.001 * speed;
    var style = Number.isFinite(Number(params.style)) ? Number(params.style) : 0;
    var activity = Number.isFinite(Number(params.activity)) ? Number(params.activity) : 1;
    var barWidth = Number.isFinite(Number(params.barWidth)) ? Number(params.barWidth) : 2.25;
    var barPitch = Number.isFinite(Number(params.barPitch)) ? Number(params.barPitch) : 6;
    var maxHeight = Number.isFinite(Number(params.maxHeight)) ? Number(params.maxHeight) : 20;
    var minHeight = Number.isFinite(Number(params.minHeight)) ? Number(params.minHeight) : 8;
    var idleOpacity = Number.isFinite(Number(params.idleOpacity)) ? Number(params.idleOpacity) : 0.45;
    var edgeFade = Number.isFinite(Number(params.edgeFade)) ? Number(params.edgeFade) : 0.14;
    device.queue.writeBuffer(frame.state.uniforms, 0, new Float32Array([
        widthPt, heightPt, rScale, timeSec,
        style, activity, barWidth, barPitch,
        maxHeight, idleOpacity, edgeFade, minHeight,
        ch(col, "r", 1.0), ch(col, "g", 1.0), ch(col, "b", 1.0), ch(col, "a", 1.0),
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: "auto",
            vertex: {
                module: frame.state.module,
                entryPoint: "vs_main",
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: "float32x2", offset: 0 },
                            { shaderLocation: 1, format: "float32x2", offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: "fs_main",
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: "triangle-list" },
        });
        frame.state.bindGroup = device.createBindGroup({
            layout: frame.state.pipeline.getBindGroupLayout(0),
            entries: [{ binding: 0, resource: { buffer: frame.state.uniforms } }],
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: "clear",
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: "store",
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, frame.state.bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}


  // Plain-HTML host for the design's setup/render module. Request the device
  // only once, when the first gesture begins. Stop drawing when it ends.
  let requested = false;
  let gpu;
  async function prepareGPU() {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return;
    const device = await adapter.requestDevice();
    const surface = canvas.cloneNode(false);
    const context = surface.getContext('webgpu');
    if (!context) { device.destroy(); return; }
    const frame = { state: {}, params, renderScale: 2 };
    setup(device, frame);
    context.configure({
      device, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'premultiplied'
    });
    // Validation errors are asynchronous. Keep the 2D path usable if a
    // browser exposes WebGPU but cannot run this shader.
    device.addEventListener('uncapturederror', () => { gpu = null; }, { once: true });
    device.lost.then(() => { gpu = null; });
    gpu = time => {
      frame.output = context.getCurrentTexture();
      frame.time = time;
      render(device, frame);
      if (wave.firstElementChild !== surface) wave.replaceChildren(surface);
    };
  }

  // CPU version of the same style-2 envelope, taper and capsule distance field.
  // Only evaluate pixels inside each bar's bounding rectangle.
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function hash(n) {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  }
  function speechEnvelope(s) {
    const gate = smooth(.32, .68, .5 + .5 * Math.sin(s * .21 + 1.15) * Math.cos(s * .095 - .4));
    const a = (.5 + .5 * Math.sin(s * 1.18 + .4)) ** 2.1;
    const b = (.5 + .5 * Math.sin(s * 2.05 - .9)) ** 2.4;
    const i = Math.floor(s * 1.45);
    const noise = mix(hash(i), hash(i + 1), smooth(0, 1, s * 1.45 - i));
    return gate * (.18 + .82 * clamp(a * .68 + b * .48)) * (.45 + .55 * noise);
  }
  const scale = 2;
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  const { barPitch, barWidth, idleOpacity, edgeFade, minHeight, maxHeight } = params;
  const radius = barWidth / 2;
  const aa = .65 / scale;
  const bars = [];
  const count = Math.floor((width / 2 - radius - .5) / barPitch);
  for (let i = -count; i <= count; i++) {
    const x = width / 2 + i * barPitch;
    const norm = x / width;
    const edge = Math.min(norm, 1 - norm);
    const taper = smooth(0, edgeFade * .85, edge);
    bars.push({
      i, x, taper,
      mask: smooth(0, edgeFade, edge),
      weight: .35 + .65 * Math.exp(-(((norm - .5) / .36) ** 2)),
      base: mix(barWidth * 1.25, minHeight, taper)
    });
  }
  let ctx, pixels;
  function renderCPU(time) {
    if (wave.firstElementChild !== canvas) wave.replaceChildren(canvas);
    if (!ctx) {
      ctx = canvas.getContext('2d');
      pixels = ctx.createImageData(canvas.width, canvas.height);
    }
    const t = time * .001 * params.speed;
    pixels.data.fill(0);
    for (const bar of bars) {
      const { i, x, base, taper, mask, weight } = bar;
      const a = .5 + .5 * Math.sin(i * .52 - t * 4.8);
      const b = .5 + .5 * Math.cos(i * .88 + t * 3.5 + 1.1);
      const pulse = clamp((speechEnvelope(i * .75 + t * 5.8) * .72 + a * b * .38) * weight * params.activity);
      const h = mix(base, Math.min(maxHeight, height - 2), smooth(.18, .95, pulse) * taper);
      const alpha = mask * mix(idleOpacity, 1, .65 + .35 * pulse);
      const halfStem = Math.max(h / 2 - radius, 0);
      const col = Math.floor((x - radius - aa) * scale);
      const row = Math.floor((height / 2 - h / 2 - aa) * scale);
      for (let py = row; py < canvas.height - row; py++) {
        const dy = Math.max(0, Math.abs((py + .5) / scale - height / 2) - halfStem);
        for (let px = col; px < (x + radius + aa) * scale; px++) {
          const dist = Math.hypot((px + .5) / scale - x, dy) - radius;
          const n = (py * canvas.width + px) * 4;
          pixels.data[n] = pixels.data[n + 1] = pixels.data[n + 2] = 255;
          pixels.data[n + 3] = 255 * alpha * (1 - smooth(-aa, aa, dist));
        }
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  wave.drawFrame = time => {
    if (!requested && navigator.gpu) {
      requested = true;
      prepareGPU().catch(() => { gpu = null; });
    }
    if (gpu) {
      try { gpu(time); return; }
      catch { gpu = null; }
    }
    renderCPU(time);
  };
})();
