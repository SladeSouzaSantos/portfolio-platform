import { fragmentShader, vertexShader } from "./ambient-shaders";
import { getAmbientPaused, subscribeAmbient } from "./ambient-preference";
import { getReducedMotion, subscribeReducedMotion } from "./motion-preference";

type Palette = { base: number[]; ink: number[]; soft: number[] };

export function createAmbientRenderer(root: HTMLDivElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  root.append(canvas);
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); root.dataset.ambientState = "fallback"; return () => {}; }
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) { canvas.remove(); root.dataset.ambientState = "fallback"; return () => {}; }
  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  const shaders: WebGLShader[] = [];
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  let disposed = false, lost = false, frame = 0;
  let time = 0, previous = 0, drawn = 0;
  let width = 1, height = 1, budget = 0, cap = 1, fps = 30;
  let strength = 0, scale = 1, distortion = 0, speed = 0, inertia = 1;
  let pointer = [0, 0], target = [0, 0], presence = 0, targetPresence = 0;
  let palette: Palette, destination: Palette;
  let colorDuration = 1;
  let slowFrames = 0;

  const number = (style: CSSStyleDeclaration, token: string) => Number.parseFloat(style.getPropertyValue(token));
  const seconds = (style: CSSStyleDeclaration, token: string) => {
    const value = style.getPropertyValue(token).trim();
    return Number.parseFloat(value) / (value.endsWith("ms") ? 1000 : 1);
  };
  const color = (style: CSSStyleDeclaration, token: string) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = style.getPropertyValue(token).trim();
    probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((channel) => channel / 255);
  };
  const canMove = () => !disposed && !lost && !document.hidden && !getReducedMotion() && fine.matches && !getAmbientPaused();
  const location = (name: string) => {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program!, name));
    return uniforms.get(name)!;
  };
  const release = () => {
    gl.useProgram(null);
    gl.deleteBuffer(buffer); gl.deleteProgram(program);
    shaders.forEach((shader) => gl.deleteShader(shader));
    shaders.length = 0; buffer = null; program = null; uniforms.clear();
  };
  const initialize = () => {
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error("Shader indisponível");
        shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("Shader incompatível");
      }
      program = gl.createProgram(); buffer = gl.createBuffer();
      if (!program || !buffer) throw new Error("WebGL indisponível");
      shaders.forEach((shader) => gl.attachShader(program!, shader)); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Programa incompatível");
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      return true;
    } catch {
      release(); root.dataset.ambientState = "fallback"; canvas.style.visibility = "hidden";
      return false;
    }
  };
  const resize = () => {
    const pixels = Math.max(1, innerWidth * innerHeight);
    const ratio = Math.min(devicePixelRatio || 1, cap, Math.sqrt(budget / pixels));
    width = Math.max(1, Math.round(innerWidth * ratio)); height = Math.max(1, Math.round(innerHeight * ratio));
    canvas.width = width; canvas.height = height;
    gl.viewport(0, 0, width, height);
  };
  const draw = () => {
    if (!program || lost || disposed) return;
    gl.useProgram(program);
    gl.uniform2f(location("u_resolution"), width, height);
    gl.uniform2f(location("u_pointer"), pointer[0], pointer[1]);
    for (const [name, value] of Object.entries({ u_presence: presence, u_time: time, u_strength: strength, u_scale: scale, u_distortion: distortion })) gl.uniform1f(location(name), value);
    for (const [name, value] of Object.entries(palette)) gl.uniform3fv(location(`u_${name}`), value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    frame = 0;
    if (!canMove()) return;
    if (!previous) previous = now;
    const elapsed = now - drawn;
    if (elapsed >= 1000 / fps) {
      const delta = Math.min((now - previous) / 1000, .1);
      previous = now; drawn = now - (elapsed % (1000 / fps)); time += delta * speed;
      const blend = 1 - Math.exp(-delta / inertia);
      pointer = pointer.map((value, index) => value + (target[index] - value) * blend);
      presence += (targetPresence - presence) * blend;
      const colorBlend = colorDuration > 0 ? 1 - Math.exp(-delta * 6 / colorDuration) : 1;
      for (const key of ["base", "ink", "soft"] as const) palette[key] = palette[key].map((value, index) => value + (destination[key][index] - value) * colorBlend);
      draw();
      // Adaptação conservadora: nunca aumenta a resolução durante a sessão.
      if (elapsed > 1000 / fps * 1.8) slowFrames += 1;
      else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > fps * 2 && budget > 120000) { budget *= .75; resize(); slowFrames = 0; }
    }
    frame = requestAnimationFrame(tick);
  };
  const synchronize = () => {
    cancelAnimationFrame(frame); frame = 0; previous = 0; drawn = 0;
    if (lost || disposed || !program) return;
    if (canMove()) { root.dataset.ambientState = "running"; frame = requestAnimationFrame(tick); }
    else {
      target = [0, 0]; pointer = [0, 0]; presence = 0; targetPresence = 0;
      palette = structuredClone(destination);
      root.dataset.ambientState = document.hidden ? "hidden" : "static";
      if (!document.hidden) draw();
    }
  };
  const refresh = () => {
    const style = getComputedStyle(root);
    destination = { base: color(style, "--ds-ambient-base"), ink: color(style, "--ds-ambient-ink"), soft: color(style, "--ds-ambient-soft") };
    colorDuration = seconds(style, "--ds-theme-duration");
    if (!palette || !canMove() || document.documentElement.dataset.themeTransition === "reveal") palette = structuredClone(destination);
    strength = number(style, "--ds-ambient-intensity"); scale = number(style, "--ds-ambient-scale");
    distortion = number(style, "--ds-ambient-distortion"); speed = number(style, "--ds-ambient-speed");
    inertia = seconds(style, "--ds-ambient-inertia"); fps = number(style, "--ds-ambient-fps");
    cap = number(style, "--ds-ambient-dpr");
    budget = Math.min(budget || Infinity, number(style, "--ds-ambient-pixels"));
    resize(); draw(); synchronize();
  };
  const pointerMove = (event: PointerEvent) => {
    if (!canMove() || event.pointerType !== "mouse") return;
    target = [event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2]; targetPresence = 1;
  };
  const rest = () => { target = [0, 0]; targetPresence = 0; };
  window.addEventListener("pointermove", pointerMove, { ...options, passive: true });
  document.documentElement.addEventListener("pointerleave", rest, options);
  window.addEventListener("blur", rest, options);
  window.addEventListener("resize", refresh, options);
  document.addEventListener("visibilitychange", synchronize, options);
  fine.addEventListener("change", refresh, options);
  const unsubscribe = subscribeAmbient(refresh);
  const unsubscribeMotion = subscribeReducedMotion(refresh);
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  observer.observe(root, { attributes: true, attributeFilter: ["data-module"] });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault(); lost = true; cancelAnimationFrame(frame); frame = 0;
    canvas.style.visibility = "hidden"; root.dataset.ambientState = "fallback";
  }, options);
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false; release();
    if (initialize()) { canvas.style.removeProperty("visibility"); refresh(); }
  }, options);
  if (initialize()) refresh();
  return () => {
    disposed = true; abort.abort(); unsubscribe(); unsubscribeMotion(); observer.disconnect();
    cancelAnimationFrame(frame); release(); canvas.remove(); delete root.dataset.ambientState;
  };
}
