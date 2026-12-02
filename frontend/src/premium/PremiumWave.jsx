import { useEffect, useRef } from "react";
import "./PremiumWave.css";

// Ported from the UniCore premium prototype's native WebGL shader.
// Runs independently of React renders; resources and animation frames are cleaned up.
const VERTEX = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t;uniform vec3 a,b,c,d;
void main(){vec2 u=gl_FragCoord.xy/r.y;vec2 p=u*1.6;
 for(int i=0;i<4;i++){float k=float(i);p+=vec2(sin(p.y*1.3+t*.35+k),cos(p.x*1.1-t*.3+k*1.7))*.55;}
 float m=.5+.5*sin(p.x*1.2+p.y*.8+t*.2),n=.5+.5*sin(p.x*.7-p.y*1.4-t*.16);
 vec3 col=mix(a,b,smoothstep(.1,.9,m));col=mix(col,c,n*.7*smoothstep(.2,.9,1.-m));
 float k=pow(.5+.5*sin(p.x*.9+p.y*1.1+3.),7.);col=mix(col,d,k*.6);
 col*=1.-.22*smoothstep(.4,1.4,length(gl_FragCoord.xy/r-.5)*1.4);
 gl_FragColor=vec4(col,1.);}`;

const PALETTES = {
  light: ["#7dd3fc", "#ffffff", "#38bdf8", "#ff2e93"],
  dark: ["#05070b", "#007ba7", "#0b2a4a", "#ff2bd6"],
};

const rgb = (hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export default function PremiumWave({ theme = "light", calm = false }) {
  const canvasRef = useRef(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return; // CSS gradient remains visible underneath when WebGL is unavailable.

    const compile = (kind, source) => {
      const shader = gl.createShader(kind);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      r: gl.getUniformLocation(program, "r"),
      t: gl.getUniformLocation(program, "t"),
      colors: ["a", "b", "c", "d"].map((name) =>
        gl.getUniformLocation(program, name),
      ),
    };
    let colors = PALETTES[themeRef.current].map(rgb);
    let t = 0;
    let previous = 0;
    let rafId = 0;
    let disposed = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const resize = () => {
      // Half viewport resolution follows the original prototype and reduces GPU cost.
      const w = Math.max(1, Math.floor(window.innerWidth / 2));
      const h = Math.max(1, Math.floor(window.innerHeight / 2));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const paint = (delta = 0) => {
      if (disposed || gl.isContextLost()) return;
      const target = PALETTES[themeRef.current].map(rgb);
      const amount = Math.min(1, delta * 3 + 0.02);
      colors = colors.map((color, i) =>
        color.map((value, j) => value + (target[i][j] - value) * amount),
      );
      t += delta;
      gl.uniform2f(uniforms.r, canvas.width, canvas.height);
      gl.uniform1f(uniforms.t, t);
      colors.forEach((color, i) => gl.uniform3fv(uniforms.colors[i], color));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const tick = (timestamp) => {
      if (disposed) return;
      const delta = previous
        ? Math.min((timestamp - previous) / 1000, 0.05)
        : 0;
      previous = timestamp;
      if (!document.hidden && !reduceMotion.matches && !calm) paint(delta);
      rafId = window.requestAnimationFrame(tick);
    };
    const onResize = () => {
      resize();
      paint(0);
    };
    const onContextLost = (event) => {
      event.preventDefault();
      window.cancelAnimationFrame(rafId);
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("resize", onResize);
    resize();
    paint(0);
    if (!reduceMotion.matches && !calm)
      rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [calm, theme]);

  return (
    <canvas ref={canvasRef} className="uc-wave-canvas" aria-hidden="true" />
  );
}
