import React, { useEffect, useRef, useState } from 'react';
import { FabricSwatch, STUDIO_ASSETS } from '../data/products';

interface TurntableCanvasProps {
  /** Current angle in degrees (0 = front, 90 = right side, 180 = back, 270 = left side) */
  angleDegRef: React.MutableRefObject<number>;
  /** Target swatch color for smooth WebGL uniform interpolation */
  swatch: FabricSwatch;
  /** Signals when textures are ready so parent can launch intro spin */
  onReady?: () => void;
  /** Render-dirty trigger counter or ref */
  needsDrawRef: React.MutableRefObject<boolean>;
}

const VERTEX_SHADER = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    vUv.y = 1.0 - vUv.y;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexFront;
  uniform sampler2D uTexSide;
  uniform sampler2D uTexBack;

  uniform float uAngleDeg;
  uniform vec3 uDressColor;
  uniform vec2 uCanvasSize;
  uniform float uImageAspect;

  // Compute cover-fitted UV so the 16:9 studio stage fills cleanly and stays centered
  vec2 fitCoverUv(vec2 uv) {
    float canvasAspect = uCanvasSize.x / max(uCanvasSize.y, 1.0);
    vec2 outUv = uv;
    if (canvasAspect > uImageAspect) {
      float scale = canvasAspect / uImageAspect;
      outUv.y = (uv.y - 0.5) / scale + 0.5;
      // Keep headroom clear near top navbar
      outUv.y -= (scale - 1.0) * 0.06;
    } else {
      float scale = uImageAspect / canvasAspect;
      outUv.x = (uv.x - 0.5) / scale + 0.5;
    }
    return outUv;
  }

  vec3 sampleAngle(int idx, vec2 uv) {
    if (idx == 0) {
      return texture2D(uTexFront, uv).rgb;
    } else if (idx == 1) {
      return texture2D(uTexSide, uv).rgb;
    } else if (idx == 2) {
      return texture2D(uTexBack, uv).rgb;
    } else {
      // 270 deg: horizontally mirrored side profile centered cleanly on the symmetrical studio
      return texture2D(uTexSide, vec2(1.0 - uv.x, uv.y)).rgb;
    }
  }

  vec3 recolorSatin(vec3 c, vec3 targetColor) {
    float maxRB = max(c.r, c.b);
    float key = (c.g - maxRB) / max(c.g, 0.001);
    float mask = smoothstep(0.03, 0.16, key);

    // Despill residual green on wrists, hijab edges, and dark glossy floor
    vec3 despilled = vec3(c.r, min(c.g, 0.54 * (c.r + c.b)), c.b);

    // Rebuild fabric satin shading from luminance value v (green channel)
    float v = clamp(c.g * 1.18, 0.0, 1.0);
    float specular = pow(v, 3.0) * 0.36;
    vec3 roomViolet = vec3(0.055, 0.025, 0.11) * (1.0 - v) * 0.65;
    vec3 rebuilt = targetColor * (0.46 + 1.06 * v) + vec3(specular) + roomViolet;

    return mix(despilled, clamp(rebuilt, 0.0, 1.0), mask);
  }

  void main() {
    vec2 uv = fitCoverUv(vUv);

    // Soft studio background fallback outside UV bounds
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.102, 0.067, 0.251, 1.0);
      return;
    }

    // Normalize angle to [0, 360)
    float normAngle = mod(mod(uAngleDeg, 360.0) + 360.0, 360.0);
    float quadrantF = normAngle / 90.0;
    int q0 = int(floor(quadrantF));
    int q1 = int(mod(float(q0 + 1), 4.0));
    float localT = fract(quadrantF);

    // Smooth S-curve transition between cardinal poses
    float blend = smoothstep(0.06, 0.94, localT);

    // Model vertical strip feathering so the architectural gallery walls stay 100% locked
    float stripX = smoothstep(0.32, 0.40, uv.x) * (1.0 - smoothstep(0.60, 0.68, uv.x));
    float stripY = smoothstep(0.04, 0.10, uv.y);
    float stripMask = stripX * stripY;

    // Subtle horizontal cylindrical parallax shift during turn between poses
    float shift = sin(localT * 3.14159265) * 0.011 * stripMask;
    vec2 uvA = vec2(uv.x - shift * (1.0 - blend), uv.y);
    vec2 uvB = vec2(uv.x + shift * blend, uv.y);

    vec3 roomBase = texture2D(uTexFront, uv).rgb;
    vec3 colA = sampleAngle(q0, uvA);
    vec3 colB = sampleAngle(q1, uvB);
    vec3 modelBlended = mix(colA, colB, blend);

    // Composite feathered model strip seamlessly over the locked studio still
    vec3 composed = mix(roomBase, modelBlended, stripMask);

    // Live satin recoloring (dress + glossy floor reflection)
    vec3 color = recolorSatin(composed, uDressColor);

    // Luminous 57-degree white arc + bright directional bead riding the elliptical floor light ring
    vec2 ringCenter = vec2(0.50, 0.845);
    vec2 ringRadii = vec2(0.165, 0.043);
    vec2 rel = (uv - ringCenter) / ringRadii;
    float radialDist = length(rel);
    float ringBand = exp(-pow((radialDist - 1.0) / 0.055, 2.0));

    // Current angle around floor ellipse (0 deg = front bottom = +PI/2)
    float theta = atan(rel.y, rel.x);
    float targetTheta = 1.5707963 - radians(normAngle);

    // Shortest angular delta in [-PI, PI]
    float dTheta = atan(sin(theta - targetTheta), cos(theta - targetTheta));

    // 57-degree (~0.5 rad half-width) bright white arc
    float arcHalfRad = radians(28.5);
    float arcMask = smoothstep(arcHalfRad, arcHalfRad * 0.28, abs(dTheta)) * ringBand;

    // Luminous moving white dot on the ellipse at targetTheta
    vec2 dotPos = ringCenter + vec2(cos(targetTheta) * ringRadii.x, sin(targetTheta) * ringRadii.y);
    vec2 aspectDelta = (uv - dotPos) * vec2(uImageAspect, 1.0);
    float dotDist = length(aspectDelta);
    float dotCore = exp(-pow(dotDist / 0.0085, 2.0));
    float dotHalo = exp(-pow(dotDist / 0.022, 2.0)) * 0.55;

    color += vec3(0.95, 0.94, 1.0) * (arcMask * 0.72 + dotCore * 1.15 + dotHalo);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function loadTexture(gl: WebGLRenderingContext, unit: number, url: string): Promise<WebGLTexture | null> {
  return new Promise((resolve) => {
    const tex = gl.createTexture();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      resolve(tex);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export const TurntableCanvas: React.FC<TurntableCanvasProps> = ({
  angleDegRef,
  swatch,
  onReady,
  needsDrawRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const targetColorRef = useRef<[number, number, number]>(swatch.linear);
  const currentColorRef = useRef<[number, number, number]>([...swatch.linear]);
  const lastDrawnAngleRef = useRef<number>(-9999);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    targetColorRef.current = swatch.linear;
    needsDrawRef.current = true;
  }, [swatch, needsDrawRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFailed(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglFailed(true);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTexFront = gl.getUniformLocation(program, 'uTexFront');
    const uTexSide = gl.getUniformLocation(program, 'uTexSide');
    const uTexBack = gl.getUniformLocation(program, 'uTexBack');
    const uAngleDeg = gl.getUniformLocation(program, 'uAngleDeg');
    const uDressColor = gl.getUniformLocation(program, 'uDressColor');
    const uCanvasSize = gl.getUniformLocation(program, 'uCanvasSize');
    const uImageAspect = gl.getUniformLocation(program, 'uImageAspect');

    gl.uniform1i(uTexFront, 0);
    gl.uniform1i(uTexSide, 1);
    gl.uniform1i(uTexBack, 2);
    gl.uniform1f(uImageAspect, 16 / 9);

    let destroyed = false;
    let texturesReady = false;
    let rafId = 0;

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        needsDrawRef.current = true;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    Promise.all([
      loadTexture(gl, 0, STUDIO_ASSETS.modelFront),
      loadTexture(gl, 1, STUDIO_ASSETS.modelSide),
      loadTexture(gl, 2, STUDIO_ASSETS.modelBack),
    ]).then(() => {
      if (destroyed) return;
      texturesReady = true;
      needsDrawRef.current = true;
      onReadyRef.current?.();
    });

    const renderLoop = () => {
      if (destroyed) return;
      rafId = requestAnimationFrame(renderLoop);
      if (!texturesReady) return;

      // Ease fabric color over ~0.33s (18% per frame at 60fps)
      const cur = currentColorRef.current;
      const tgt = targetColorRef.current;
      let colorMoving = false;
      for (let i = 0; i < 3; i++) {
        const diff = tgt[i] - cur[i];
        if (Math.abs(diff) > 0.0008) {
          cur[i] += diff * 0.16;
          colorMoving = true;
        } else {
          cur[i] = tgt[i];
        }
      }

      const angle = angleDegRef.current;
      const angleChanged = Math.abs(angle - lastDrawnAngleRef.current) > 0.015;

      // Performance rule: redraw GPU canvas ONLY when angle or color changes
      if (!needsDrawRef.current && !colorMoving && !angleChanged) {
        return;
      }

      needsDrawRef.current = false;
      lastDrawnAngleRef.current = angle;

      gl.uniform1f(uAngleDeg, angle);
      gl.uniform3f(uDressColor, cur[0], cur[1], cur[2]);
      gl.uniform2f(uCanvasSize, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [angleDegRef, needsDrawRef]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1A1140]">
      {/* Soft blurred room backdrop beneath the canvas for ultrawide framing */}
      <img
        src={STUDIO_ASSETS.modelFront}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-3xl"
      />

      {webglFailed ? (
        <img
          src={STUDIO_ASSETS.garmentIvory}
          alt="فستان فيلّوم الساتان المحتشم"
          referrerPolicy="no-referrer"
          className="relative z-10 mx-auto h-full w-full object-contain"
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-label="عرض تفاعلي ثلاثي الأبعاد بزاوية ٣٦٠ درجة لفستان فيلّوم الساتان المحتشم"
          className="relative z-10 block h-full w-full"
        />
      )}
    </div>
  );
};
