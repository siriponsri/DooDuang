import * as THREE from "/static/vendor/three.module.min.js";

const canvas = document.querySelector("#celestial-canvas");
const visual = document.querySelector(".hero-visual");
const control = document.querySelector("#celestial-control");

if (canvas && visual) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090b13, 0.048);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 70);
    camera.position.set(0, 0.1, 7.2);

    const world = new THREE.Group();
    scene.add(world);

    const seeded = (() => {
      let seed = 48611;
      return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
    })();

    function createAtlasTexture() {
      const textureCanvas = document.createElement("canvas");
      textureCanvas.width = 768;
      textureCanvas.height = 384;
      const context = textureCanvas.getContext("2d");
      const base = context.createLinearGradient(0, 0, textureCanvas.width, textureCanvas.height);
      base.addColorStop(0, "#1a2433");
      base.addColorStop(0.42, "#556171");
      base.addColorStop(0.72, "#7f695e");
      base.addColorStop(1, "#29313c");
      context.fillStyle = base;
      context.fillRect(0, 0, textureCanvas.width, textureCanvas.height);

      for (let index = 0; index < 720; index += 1) {
        const x = seeded() * textureCanvas.width;
        const y = seeded() * textureCanvas.height;
        const radius = 2 + seeded() * 34;
        const warm = seeded() > 0.56;
        const alpha = 0.018 + seeded() * 0.1;
        context.beginPath();
        context.fillStyle = warm ? `rgba(231, 170, 125, ${alpha})` : `rgba(148, 185, 190, ${alpha})`;
        context.ellipse(x, y, radius * (1.2 + seeded()), radius * 0.48, seeded() * Math.PI, 0, Math.PI * 2);
        context.fill();
      }

      context.globalCompositeOperation = "screen";
      for (let line = 0; line < 18; line += 1) {
        context.beginPath();
        context.strokeStyle = `rgba(238, 208, 151, ${0.02 + seeded() * 0.04})`;
        context.lineWidth = 1 + seeded() * 2;
        const y = seeded() * textureCanvas.height;
        context.moveTo(0, y);
        context.bezierCurveTo(
          textureCanvas.width * 0.3,
          y + (seeded() - 0.5) * 90,
          textureCanvas.width * 0.7,
          y + (seeded() - 0.5) * 90,
          textureCanvas.width,
          y + (seeded() - 0.5) * 50,
        );
        context.stroke();
      }

      const texture = new THREE.CanvasTexture(textureCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return texture;
    }

    const sphereGeometry = new THREE.SphereGeometry(1.78, 72, 54);
    const atlasTexture = createAtlasTexture();
    const planet = new THREE.Mesh(
      sphereGeometry,
      new THREE.MeshStandardMaterial({
        map: atlasTexture,
        roughness: 0.88,
        metalness: 0.02,
        bumpMap: atlasTexture,
        bumpScale: 0.035,
      }),
    );
    planet.rotation.z = -0.16;
    world.add(planet);

    const wireframe = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(1.79, 24, 16)),
      new THREE.LineBasicMaterial({ color: 0xf1d294, transparent: true, opacity: 0.045 }),
    );
    wireframe.rotation.copy(planet.rotation);
    world.add(wireframe);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.86, 48, 36),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorldPosition;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vWorldPosition;
          void main() {
            vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
            float rim = pow(0.72 - dot(vNormal, viewDirection), 2.6);
            vec3 color = mix(vec3(0.27, 0.57, 0.63), vec3(0.93, 0.57, 0.35), rim);
            gl_FragColor = vec4(color, rim * 0.52);
          }
        `,
      }),
    );
    world.add(atmosphere);

    function orbit(radiusX, radiusY, rotationX, rotationY, color, opacity) {
      const points = [];
      for (let index = 0; index <= 180; index += 1) {
        const angle = (index / 180) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * radiusX, Math.sin(angle) * radiusY, 0));
      }
      const line = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
      );
      line.rotation.x = rotationX;
      line.rotation.y = rotationY;
      world.add(line);
      return line;
    }

    const orbitThai = orbit(2.48, 0.76, 1.04, 0.18, 0xdf685f, 0.46);
    const orbitBazi = orbit(2.63, 0.96, 0.42, -0.42, 0xe4b85d, 0.37);
    const orbitWest = orbit(2.35, 0.62, 1.34, 0.62, 0x78b7bd, 0.42);

    const nodeGroup = new THREE.Group();
    const nodeData = [
      [0xdf685f, 2.05, 0.72, 0.12],
      [0xe4b85d, -2.32, -0.28, 0.25],
      [0x78b7bd, 1.75, -1.12, 0.5],
    ];
    for (const [color, x, y, z] of nodeData) {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        new THREE.MeshBasicMaterial({ color }),
      );
      node.position.set(x, y, z);
      nodeGroup.add(node);
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.09, 0.105, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
      );
      halo.position.copy(node.position);
      halo.lookAt(camera.position);
      nodeGroup.add(halo);
    }
    world.add(nodeGroup);

    const starPositions = [];
    const starColors = [];
    const cool = new THREE.Color(0x91aabf);
    const warm = new THREE.Color(0xe5c487);
    for (let index = 0; index < 720; index += 1) {
      const radius = 8 + seeded() * 18;
      const theta = seeded() * Math.PI * 2;
      const phi = Math.acos(2 * seeded() - 1);
      starPositions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
      const color = seeded() > 0.82 ? warm : cool;
      starColors.push(color.r, color.g, color.b);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    starGeometry.setAttribute("color", new THREE.Float32BufferAttribute(starColors, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        size: 0.026,
        vertexColors: true,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: true,
      }),
    );
    scene.add(stars);

    scene.add(new THREE.HemisphereLight(0x8ba4b9, 0x2a1720, 1.35));
    const key = new THREE.DirectionalLight(0xffd992, 4.1);
    key.position.set(-3.8, 2.4, 4.8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x5aa4b0, 3.2);
    rim.position.set(4.4, -1.8, -1.5);
    scene.add(rim);

    const targetRotation = { x: 0, y: 0 };
    const drag = { active: false, moved: false, pointerId: null, x: 0, y: 0 };
    let visible = true;
    let frame = 0;
    let lastTime = 0;
    let introEndsAt = reducedMotion.matches ? 0 : performance.now() + 6000;

    function setWorldPosition() {
      const narrow = visual.clientWidth < 720;
      world.position.x = narrow ? 1.18 : 2.05;
      world.position.y = narrow ? -0.38 : 0.12;
      world.scale.setScalar(narrow ? 0.82 : 1);
    }

    function resize() {
      const width = Math.max(1, visual.clientWidth);
      const height = Math.max(1, visual.clientHeight);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, width < 720 ? 1.2 : 1.5);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      setWorldPosition();
      renderer.render(scene, camera);
    }

    function requestRender() {
      if (!frame && visible && !document.hidden) frame = window.requestAnimationFrame(animate);
    }

    function animate(time) {
      frame = 0;
      if (!visible || document.hidden) return;
      const delta = Math.min((time - lastTime) / 1000 || 0, 0.05);
      lastTime = time;
      const introActive = !reducedMotion.matches && time < introEndsAt;
      if (introActive) {
        planet.rotation.y += delta * 0.06;
        wireframe.rotation.y = planet.rotation.y;
        orbitThai.rotation.z += delta * 0.025;
        orbitBazi.rotation.z -= delta * 0.018;
        orbitWest.rotation.z += delta * 0.012;
        stars.rotation.y += delta * 0.003;
      }
      const smoothing = reducedMotion.matches ? 1 : 0.16;
      world.rotation.y += (targetRotation.y - world.rotation.y) * smoothing;
      world.rotation.x += (targetRotation.x - world.rotation.x) * smoothing;
      renderer.render(scene, camera);
      const unsettled = Math.abs(targetRotation.y - world.rotation.y) > 0.001
        || Math.abs(targetRotation.x - world.rotation.x) > 0.001;
      if (introActive || unsettled || drag.active) requestRender();
    }

    function beginDrag(event) {
      drag.active = true;
      drag.moved = false;
      drag.pointerId = event.pointerId;
      drag.x = event.clientX;
      drag.y = event.clientY;
      introEndsAt = 0;
      control.classList.add("is-dragging");
      control.setPointerCapture?.(event.pointerId);
      requestRender();
    }

    function moveDrag(event) {
      if (!drag.active || event.pointerId !== drag.pointerId) return;
      const deltaX = event.clientX - drag.x;
      const deltaY = event.clientY - drag.y;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 3) drag.moved = true;
      targetRotation.y += deltaX * 0.009;
      targetRotation.x = THREE.MathUtils.clamp(targetRotation.x + deltaY * 0.006, -0.6, 0.6);
      drag.x = event.clientX;
      drag.y = event.clientY;
      requestRender();
    }

    function endDrag(event) {
      if (!drag.active || event.pointerId !== drag.pointerId) return;
      control.releasePointerCapture?.(event.pointerId);
      drag.active = false;
      drag.pointerId = null;
      control.classList.remove("is-dragging");
      if (!drag.moved) targetRotation.y += Math.PI / 5;
      requestRender();
    }

    if (control) {
      control.addEventListener("pointerdown", beginDrag);
      control.addEventListener("pointermove", moveDrag);
      control.addEventListener("pointerup", endDrag);
      control.addEventListener("pointercancel", endDrag);
      control.addEventListener("keydown", (event) => {
        const steps = {
          ArrowLeft: [0, -0.24],
          ArrowRight: [0, 0.24],
          ArrowUp: [-0.18, 0],
          ArrowDown: [0.18, 0],
        };
        if (!steps[event.key]) return;
        event.preventDefault();
        introEndsAt = 0;
        targetRotation.x = THREE.MathUtils.clamp(targetRotation.x + steps[event.key][0], -0.6, 0.6);
        targetRotation.y += steps[event.key][1];
        requestRender();
      });
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(visual);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestRender();
    }, { threshold: 0.02 });
    visibilityObserver.observe(visual);

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      visual.dataset.threeState = "fallback";
      window.cancelAnimationFrame(frame);
      frame = 0;
      if (control) control.disabled = true;
    });

    resize();
    renderer.render(scene, camera);
    visual.dataset.threeState = "ready";
    requestRender();
    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        world.rotation.set(targetRotation.x, targetRotation.y, 0);
        renderer.render(scene, camera);
      } else {
        lastTime = performance.now();
        introEndsAt = performance.now() + 2500;
        requestRender();
      }
    };
    if (typeof reducedMotion.addEventListener === "function") reducedMotion.addEventListener("change", handleMotionChange);
    else reducedMotion.addListener(handleMotionChange);
  } catch {
    visual.dataset.threeState = "fallback";
    if (control) control.disabled = true;
  }
}
