"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Real-time 3D backdrop for the home hero (Client Component, WebGL).
 *
 * A glowing "sunrise" core sits inside tilted orbit rings, with travelling
 * light nodes and a slowly turning particle network around it. The scene
 * follows the pointer (desktop) or device tilt-free touch drags, and dollies
 * back as the hero scrolls away.
 *
 * Performance and access rules:
 *  - three.js is imported only after the page is interactive, so it never
 *    blocks the first paint or the LCP image.
 *  - rendering stops when the hero is off screen or the tab is hidden.
 *  - prefers-reduced-motion draws one still frame and never animates.
 *  - no WebGL: nothing renders and the CSS gradient behind it remains.
 *  - the canvas is decorative and hidden from assistive technology.
 */
export function HeroScene({ anchor, className }: { anchor: RefObject<HTMLElement | null>; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      const THREE = await import("three");
      if (disposed) return;

      const canvas = document.createElement("canvas");
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: window.devicePixelRatio < 2, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: keep the CSS backdrop.
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.matchMedia("(max-width: 767px)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
      renderer.setClearColor(0x000000, 0);
      canvas.className = "block h-full w-full";
      el.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0, 11);

      // Everything orbits this rig, which is moved to sit behind the 3D stage.
      const rig = new THREE.Group();
      scene.add(rig);
      const world = new THREE.Group();
      rig.add(world);

      // ---- Sun core: fresnel-lit sphere + soft halo ------------------------
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 64, 64),
        new THREE.ShaderMaterial({
          transparent: true,
          uniforms: { uTime: { value: 0 } },
          vertexShader: /* glsl */ `
            varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main(){
              vec4 mv = modelViewMatrix * vec4(position,1.0);
              vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: /* glsl */ `
            uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main(){
              float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.2);
              float bands = 0.5 + 0.5 * sin(vP.y * 9.0 + uTime * 1.2 + sin(vP.x * 4.0 + uTime) * 1.5);
              vec3 deep = vec3(1.0, 0.45, 0.06);
              vec3 gold = vec3(1.0, 0.78, 0.25);
              vec3 col = mix(deep, gold, bands * 0.55 + 0.25);
              col = mix(col, vec3(1.0, 0.95, 0.8), f * 0.85);
              gl_FragColor = vec4(col, 0.97);
            }`,
        }),
      );
      // The sun rises behind the top-right corner of the photo ring.
      const sun = new THREE.Group();
      sun.position.set(2.35, 1.75, -1.6);
      sun.add(core);
      world.add(sun);

      const haloTexture = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const g = c.getContext("2d")!;
        const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        grad.addColorStop(0, "rgba(255,190,80,0.85)");
        grad.addColorStop(0.25, "rgba(255,150,40,0.45)");
        grad.addColorStop(0.6, "rgba(255,140,60,0.12)");
        grad.addColorStop(1, "rgba(255,140,60,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })();
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, transparent: true, depthWrite: false }));
      halo.scale.setScalar(5.2);
      sun.add(halo);

      // ---- Orbit rings with travelling light nodes ------------------------
      const ringSpecs = [
        { r: 2.1, tilt: [1.25, 0.2, 0], speed: 0.35, color: 0x1565f0 },
        { r: 2.9, tilt: [1.05, -0.55, 0.3], speed: -0.22, color: 0x5b9bff },
        { r: 3.7, tilt: [1.4, 0.65, -0.2], speed: 0.14, color: 0xff8a1f },
      ] as const;
      const nodeGeometry = new THREE.SphereGeometry(0.075, 16, 16);
      const rings = ringSpecs.map((spec) => {
        const plane = new THREE.Group();
        plane.rotation.set(spec.tilt[0], spec.tilt[1], spec.tilt[2]);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(spec.r, 0.012, 8, 220),
          new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.55 }),
        );
        plane.add(ring);
        const nodes = [0, Math.PI * 0.66, Math.PI * 1.33].map((phase) => {
          const node = new THREE.Mesh(nodeGeometry, new THREE.MeshBasicMaterial({ color: spec.color }));
          node.userData.phase = phase;
          plane.add(node);
          return node;
        });
        world.add(plane);
        return { plane, nodes, spec };
      });

      // ---- Particle network -----------------------------------------------
      const count = small ? 260 : 620;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const palette = [new THREE.Color(0x1565f0), new THREE.Color(0x5b9bff), new THREE.Color(0x0b3a8a), new THREE.Color(0xff9a3c)];
      for (let i = 0; i < count; i++) {
        // Spherical shell, flattened a little into a disc for a galaxy feel.
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const rad = 4 + Math.pow(Math.random(), 0.8) * 3.2;
        const s = Math.sqrt(1 - u * u);
        positions.set([Math.cos(a) * s * rad, u * rad * 0.55, Math.sin(a) * s * rad], i * 3);
        const c = palette[Math.random() < 0.12 ? 3 : Math.floor(Math.random() * 3)];
        colors.set([c.r, c.g, c.b], i * 3);
        sizes[i] = 0.6 + Math.random() * 1.6;
      }
      const pointsGeometry = new THREE.BufferGeometry();
      pointsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      pointsGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      pointsGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
      const pointsMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uScale: { value: renderer.getPixelRatio() * 26 }, uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute float size; attribute vec3 color; varying vec3 vC; varying float vA;
          uniform float uScale; uniform float uTime;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + position.x * 3.0 + position.z * 2.0);
            gl_PointSize = size * uScale * twinkle / -mv.z;
            vA = clamp((18.0 + mv.z) / 12.0, 0.15, 1.0);
            vC = color; gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vC; varying float vA;
          void main(){
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            gl_FragColor = vec4(vC, smoothstep(0.5, 0.1, d) * vA * 0.9);
          }`,
      });
      const cloud = new THREE.Group();
      cloud.add(new THREE.Points(pointsGeometry, pointsMaterial));

      // Connect close neighbours once; the lines turn with the cloud.
      const linkLimit = small ? 260 : 700;
      const linkPositions: number[] = [];
      for (let i = 0; i < count && linkPositions.length / 6 < linkLimit; i++) {
        for (let j = i + 1; j < count; j++) {
          const dx = positions[i * 3] - positions[j * 3];
          const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
          const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < 0.85) {
            linkPositions.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2], positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]);
          }
        }
      }
      const linkGeometry = new THREE.BufferGeometry();
      linkGeometry.setAttribute("position", new THREE.Float32BufferAttribute(linkPositions, 3));
      cloud.add(new THREE.LineSegments(linkGeometry, new THREE.LineBasicMaterial({ color: 0x3f7fe8, transparent: true, opacity: 0.11, depthWrite: false })));
      world.add(cloud);

      // ---- Layout: keep the rig behind the 3D stage -----------------------
      const ndc = new THREE.Vector3();
      const place = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const box = el.getBoundingClientRect();
        const target = anchor.current?.getBoundingClientRect();
        const cx = target ? target.left + target.width / 2 - box.left : w * 0.7;
        const cy = target ? target.top + target.height / 2 - box.top : h * 0.5;
        ndc.set((cx / w) * 2 - 1, -(cy / h) * 2 + 1, 0.5).unproject(camera);
        const dir = ndc.sub(camera.position).normalize();
        const dist = -camera.position.z / dir.z;
        rig.position.copy(camera.position).addScaledVector(dir, dist);
        rig.scale.setScalar(small ? 0.62 : Math.min(1, w / 1500 + 0.2));
      };

      // ---- Interaction ----------------------------------------------------
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      let scroll = 0;
      const onPointer = (e: PointerEvent) => {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      const onScroll = () => {
        scroll = Math.min(1, Math.max(0, window.scrollY / Math.max(1, el.clientHeight)));
      };

      let last = performance.now();
      const delta = () => { const now = performance.now(); const d = (now - last) / 1000; last = now; return d; };
      let time = 0;
      const draw = (dt: number) => {
        time += dt;
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
        (core.material as InstanceType<typeof THREE.ShaderMaterial>).uniforms.uTime.value = time;
        pointsMaterial.uniforms.uTime.value = time;
        core.rotation.y = time * 0.2;
        halo.scale.setScalar(5.2 + Math.sin(time * 1.3) * 0.25);
        for (const { plane, nodes, spec } of rings) {
          plane.rotation.z = spec.tilt[2] + time * spec.speed;
          for (const node of nodes) {
            const p = node.userData.phase + time * spec.speed * 1.8;
            node.position.set(Math.cos(p) * spec.r, Math.sin(p) * spec.r, 0);
          }
        }
        cloud.rotation.y = time * 0.045;
        cloud.rotation.x = Math.sin(time * 0.15) * 0.08;
        world.rotation.y = pointer.x * 0.45;
        world.rotation.x = pointer.y * 0.25;
        world.position.y = Math.sin(time * 0.6) * 0.12;
        camera.position.z = 11 + scroll * 5;
        camera.position.y = -scroll * 1.5;
        renderer.render(scene, camera);
      };

      let frame = 0;
      let visible = true;
      const loop = () => {
        frame = 0;
        if (!visible || document.hidden) return;
        draw(Math.min(delta(), 0.05));
        frame = requestAnimationFrame(loop);
      };
      const kick = () => {
        if (reduced || frame || !visible || document.hidden) return;
        delta();
        frame = requestAnimationFrame(loop);
      };

      place();
      onScroll();
      draw(reduced ? 2.4 : 0); // first (or only) frame
      setReady(true);

      const resize = new ResizeObserver(() => {
        place();
        if (reduced) draw(0);
      });
      resize.observe(el);
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        kick();
      });
      io.observe(el);
      const onVisibility = () => kick();
      document.addEventListener("visibilitychange", onVisibility);
      if (!reduced) {
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        kick();
      }

      cleanup = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        scene.traverse((o) => {
          const mesh = o as InstanceType<typeof THREE.Mesh>;
          mesh.geometry?.dispose();
          const m = mesh.material as { dispose?: () => void } | undefined;
          m?.dispose?.();
        });
        haloTexture.dispose();
        renderer.dispose();
        canvas.remove();
      };
    };

    // Wait for the browser to be idle so the 3D engine never competes with
    // the first paint, the LCP image or hydration.
    const hasIdle = typeof window.requestIdleCallback === "function";
    const handle = hasIdle
      ? window.requestIdleCallback(() => void start(), { timeout: 2000 })
      : window.setTimeout(() => void start(), 300);
    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      cleanup?.();
    };
  }, [anchor]);

  return (
    <div
      ref={host}
      aria-hidden
      className={`pointer-events-none transition-opacity duration-1000 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"} ${className ?? ""}`}
    />
  );
}
