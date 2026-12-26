import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import {
  AERIAL_OVERVIEW,
  CAMPUS_LANDMARKS,
  DRIVE_ROUTE,
  KIT_COORDS,
  resolveLandmarkIdFromName,
  type CampusLandmark,
  type LandmarkCategory,
} from './campusData';
import './campus-map.css';

gsap.registerPlugin(ScrollTrigger);

const MAP_TITLE_WORDS = [
  { word: 'CAMPUS', offset: 0 },
  { word: '3D', offset: 7 },
  { word: 'MAP', offset: 10 },
];
const TOTAL_ZONES = String(CAMPUS_LANDMARKS.length).padStart(2, '0');
const DRIVE_CYCLE_SECONDS = 60;

const FILTERS: { id: 'all' | LandmarkCategory; label: string }[] = [
  { id: 'all', label: 'All Zones' },
  { id: 'fest', label: 'Fest Venues' },
  { id: 'academic', label: 'Academic & Labs' },
  { id: 'amenity', label: 'Arrival & Hostels' },
];

/** Resolves a CSS custom property into a THREE.Color without hardcoded hex inside TSX. */
function resolveColor(cssVar: string, el: HTMLElement, fallback: string): THREE.Color {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  probe.style.color = cssVar;
  el.appendChild(probe);
  const val = getComputedStyle(probe).color || fallback;
  probe.remove();
  try {
    return new THREE.Color(val);
  } catch {
    return new THREE.Color(fallback);
  }
}

interface CampusMapSectionProps {
  paused?: boolean;
}

export function CampusMapSection({ paused = false }: CampusMapSectionProps) {
  const [viewMode, setViewMode] = useState<'3d' | 'tour'>('3d');
  const [filter, setFilter] = useState<'all' | LandmarkCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(CAMPUS_LANDMARKS[0].id);
  const [isAerial, setIsAerial] = useState<boolean>(false);
  const [isDriving, setIsDriving] = useState<boolean>(true);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [modelReady, setModelReady] = useState<boolean>(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [rolled, setRolled] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const reduced = useReducedMotion();
  const isStatic = reduced || paused;

  const visibleLandmarks = useMemo(
    () =>
      filter === 'all'
        ? CAMPUS_LANDMARKS
        : CAMPUS_LANDMARKS.filter((item) => item.category === filter),
    [filter],
  );

  const activeLandmark: CampusLandmark = useMemo(
    () => CAMPUS_LANDMARKS.find((l) => l.id === selectedId) ?? CAMPUS_LANDMARKS[0],
    [selectedId],
  );

  // Camera flight & tour refs shared cleanly with Three.js loop
  const cameraFlightRef = useRef<{
    active: boolean;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    progress: number;
  } | null>(null);

  const orbitRef = useRef<OrbitControls | null>(null);
  const cameraObjRef = useRef<THREE.PerspectiveCamera | null>(null);
  const beaconRef = useRef<THREE.Group | null>(null);

  const activeLandmarkRef = useRef<CampusLandmark>(activeLandmark);
  activeLandmarkRef.current = activeLandmark;
  const selectedIdRef = useRef<string>(selectedId);
  selectedIdRef.current = selectedId;
  const isDrivingRef = useRef<boolean>(isDriving && !isStatic);
  isDrivingRef.current = isDriving && !isStatic;
  const driveProgressRef = useRef<number>(0);

  const flyToLandmark = (lm: CampusLandmark) => {
    setViewMode('3d');
    setSelectedId(lm.id);
    setIsAerial(false);
    setIsDriving(false);
    isDrivingRef.current = false;

    const cam = cameraObjRef.current;
    const ctrl = orbitRef.current;
    if (!cam || !ctrl) return;

    const [lx, ly, lz] = lm.position;
    const toTarget = new THREE.Vector3(lx, ly + 1.5, lz);
    const toPos = new THREE.Vector3(...lm.cameraPosition);

    if (isStatic) {
      cam.position.copy(toPos);
      ctrl.target.copy(toTarget);
      ctrl.update();
      cameraFlightRef.current = null;
      return;
    }

    cameraFlightRef.current = {
      active: true,
      fromPos: cam.position.clone(),
      toPos,
      fromTarget: ctrl.target.clone(),
      toTarget,
      progress: 0,
    };
  };

  const resetAerialView = () => {
    setIsAerial(true);
    setIsDriving(false);
    isDrivingRef.current = false;

    const cam = cameraObjRef.current;
    const ctrl = orbitRef.current;
    if (!cam || !ctrl) return;

    const toPos = new THREE.Vector3(...AERIAL_OVERVIEW.position);
    const toTarget = new THREE.Vector3(...AERIAL_OVERVIEW.target);

    if (isStatic) {
      cam.position.copy(toPos);
      ctrl.target.copy(toTarget);
      ctrl.update();
      cameraFlightRef.current = null;
      return;
    }

    cameraFlightRef.current = {
      active: true,
      fromPos: cam.position.clone(),
      toPos,
      fromTarget: ctrl.target.clone(),
      toTarget,
      progress: 0,
    };
  };

  const toggleDriveTour = () => {
    if (isStatic) return;
    if (isDriving) {
      setIsDriving(false);
      isDrivingRef.current = false;
      return;
    }
    // Start or resume smooth drive from the waypoint matching current selected zone
    const wpIdx = Math.max(
      0,
      DRIVE_ROUTE.findIndex((wp) => wp.landmarkId === selectedId),
    );
    driveProgressRef.current = wpIdx / DRIVE_ROUTE.length;
    cameraFlightRef.current = null;
    setIsAerial(false);
    setIsDriving(true);
    isDrivingRef.current = true;
  };

  const handleNextStop = () => {
    const idx = CAMPUS_LANDMARKS.findIndex((item) => item.id === selectedId);
    const next = CAMPUS_LANDMARKS[(idx + 1) % CAMPUS_LANDMARKS.length];
    flyToLandmark(next);
  };

  useGSAP(
    () => {
      if (isStatic || !sectionRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: '.campus-header',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          setRolled(true);
          resetTimer = window.setTimeout(() => setRolled(false), 1150);
        },
      });

      return () => {
        trigger.kill();
        if (resetTimer !== null) window.clearTimeout(resetTimer);
      };
    },
    { scope: sectionRef, dependencies: [isStatic], revertOnUpdate: true },
  );

  // Move floating 3D roof beacon smoothly when active landmark changes
  useEffect(() => {
    const beacon = beaconRef.current;
    if (!beacon) return;
    beacon.position.set(
      activeLandmark.position[0],
      activeLandmark.pinHeight + 2.2,
      activeLandmark.position[2],
    );
  }, [activeLandmark]);

  // Load kit_campus_clone.blend (exported as GLB) and drive Three.js animations & tour
  useEffect(() => {
    if (viewMode !== '3d') return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || webglError) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const cDaySky = resolveColor('var(--color-map-day-sky)', wrap, 'rgb(194, 212, 230)');
    const cDayFog = resolveColor('var(--color-map-day-fog)', wrap, 'rgb(210, 221, 232)');
    const cGround = resolveColor('var(--color-map-ground)', wrap, 'rgb(20, 26, 36)');
    const cGlass = resolveColor('var(--color-map-glass)', wrap, 'rgb(46, 120, 210)');
    const cRed = resolveColor('var(--color-event-red)', wrap, 'rgb(226, 59, 46)');
    const cGold = resolveColor('var(--color-pass-gold)', wrap, 'rgb(237, 197, 49)');
    const cWhite = resolveColor('var(--color-pure-white)', wrap, 'rgb(255, 255, 255)');

    renderer.setClearColor(cDaySky, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(cDayFog, 340, 1250);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.8, 2600);
    camera.position.set(...AERIAL_OVERVIEW.position);
    cameraObjRef.current = camera;

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...AERIAL_OVERVIEW.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 8;
    controls.maxDistance = 420;
    controls.panSpeed = 0.9;
    controls.update();
    orbitRef.current = controls;

    // Pause automatic tour/flight seamlessly whenever user drags/zooms directly
    const onUserInteract = () => {
      cameraFlightRef.current = null;
      if (isDrivingRef.current) {
        isDrivingRef.current = false;
        setIsDriving(false);
      }
    };
    controls.addEventListener('start', onUserInteract);

    // Afternoon KIT campus sunlight + sky hemisphere fill
    const hemi = new THREE.HemisphereLight(cWhite, cGround, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(cWhite, 2.35);
    sun.position.set(-80, 125, 95);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -190;
    sun.shadow.camera.right = 190;
    sun.shadow.camera.top = 190;
    sun.shadow.camera.bottom = -190;
    sun.shadow.camera.near = 15;
    sun.shadow.camera.far = 480;
    sun.shadow.bias = -0.00045;
    scene.add(sun);

    const fillLight = new THREE.DirectionalLight(cGlass, 0.55);
    fillLight.position.set(110, 48, -90);
    scene.add(fillLight);

    // Smooth closed spline curves for driving cleanly around ALL campus areas
    const camCurve = new THREE.CatmullRomCurve3(
      DRIVE_ROUTE.map((wp) => new THREE.Vector3(...wp.camera)),
      true,
      'catmullrom',
      0.5,
    );
    const lookCurve = new THREE.CatmullRomCurve3(
      DRIVE_ROUTE.map((wp) => new THREE.Vector3(...wp.lookAt)),
      true,
      'catmullrom',
      0.5,
    );

    const trackDisposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      trackDisposables.push(res);
      return res;
    };

    const mRed = track(new THREE.MeshStandardMaterial({ color: cRed, roughness: 0.35 }));
    const mGold = track(
      new THREE.MeshStandardMaterial({ color: cGold, roughness: 0.25, metalness: 0.3 }),
    );

    // Animated floating roof beacon highlighting active zone
    const beacon = new THREE.Group();
    const ringGeo = track(new THREE.TorusGeometry(3.2, 0.42, 12, 36));
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, mGold);
    beacon.add(ringMesh);
    const diamondGeo = track(new THREE.OctahedronGeometry(1.65, 0));
    const diamondMesh = new THREE.Mesh(diamondGeo, mRed);
    diamondMesh.position.y = 1.9;
    beacon.add(diamondMesh);
    beacon.position.set(
      activeLandmarkRef.current.position[0],
      activeLandmarkRef.current.pinHeight + 2.2,
      activeLandmarkRef.current.position[2],
    );
    scene.add(beacon);
    beaconRef.current = beacon;

    // Load exported Blender KIT Campus GLB
    const loader = new GLTFLoader();
    let campusRoot: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let disposed = false;

    setModelReady(false);
    setModelError(null);
    setLoadProgress(5);

    loader.load(
      KIT_COORDS.campusModelUrl,
      (gltf) => {
        if (disposed) return;
        campusRoot = gltf.scene;

        campusRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const name = child.name || '';
            const isFlatFloor =
              name === 'Outer_Terrain' ||
              name === 'Campus_Base_Ground' ||
              name.startsWith('Distant_Lake') ||
              name.endsWith('_RedEarth');
            child.castShadow = !isFlatFloor;
            child.receiveShadow = true;
          }
        });

        scene.add(campusRoot);

        // Play all Blender prop/vehicle/character/foliage animations simultaneously
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(campusRoot);
          for (const clip of gltf.animations) {
            // Camera flight is orchestrated smoothly via our full-campus drive spline & OrbitControls
            if (
              clip.name.startsWith('Cam_00_') ||
              clip.name.startsWith('Drone_LookAt_Target')
            ) {
              continue;
            }
            const action = mixer.clipAction(clip);
            action.play();
          }
          // Step mixer once so frame-0 props are placed immediately even in reduced motion
          mixer.update(0.016);
        }

        setLoadProgress(100);
        setModelReady(true);
      },
      (evt) => {
        if (disposed || !evt.total) return;
        const pct = Math.min(98, Math.round((evt.loaded / evt.total) * 100));
        setLoadProgress(pct);
      },
      () => {
        if (disposed) return;
        setModelError('Could not load 3D campus model.');
      },
    );

    // Click picking across real Blender building meshes
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!campusRoot) return;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(campusRoot, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && cur !== campusRoot) {
          const hitId = resolveLandmarkIdFromName(cur.name || '');
          if (hitId) {
            const found = CAMPUS_LANDMARKS.find((item) => item.id === hitId);
            if (found) {
              flyToLandmark(found);
              return;
            }
          }
          cur = cur.parent;
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // Resize observer
    let width = 1;
    let height = 1;
    const resize = (w: number, h: number) => {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < 520 ? 58 : 44;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(wrap);

    const proj = new THREE.Vector3();
    const driveCamPos = new THREE.Vector3();
    const driveLookPos = new THREE.Vector3();
    let raf = 0;
    let visible = true;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      if (mixer && !isStatic) {
        mixer.update(dt);
      }

      if (isDrivingRef.current && campusRoot) {
        const nextU = (driveProgressRef.current + dt / DRIVE_CYCLE_SECONDS) % 1;
        const safeU = Math.min(0.999999, Math.max(0, nextU < 0 ? nextU + 1 : nextU));
        driveProgressRef.current = safeU;
        camCurve.getPointAt(safeU, driveCamPos);
        lookCurve.getPointAt(safeU, driveLookPos);

        const lerpAlpha = 1 - Math.exp(-dt * 4.5);
        camera.position.lerp(driveCamPos, lerpAlpha);
        controls.target.lerp(driveLookPos, lerpAlpha);

        const wpIndex = Math.floor(safeU * DRIVE_ROUTE.length) % DRIVE_ROUTE.length;
        const zoneId = DRIVE_ROUTE[wpIndex].landmarkId;
        if (zoneId !== selectedIdRef.current) {
          selectedIdRef.current = zoneId;
          setSelectedId(zoneId);
        }
      } else {
        const flight = cameraFlightRef.current;
        if (flight && flight.active) {
          flight.progress = Math.min(1, flight.progress + dt * 1.45);
          const t = 1 - Math.pow(1 - flight.progress, 3);
          camera.position.lerpVectors(flight.fromPos, flight.toPos, t);
          controls.target.lerpVectors(flight.fromTarget, flight.toTarget, t);
          if (flight.progress >= 1) flight.active = false;
        }
      }

      if (!isStatic) {
        ringMesh.rotation.z += dt * 1.2;
        diamondMesh.rotation.y += dt * 1.8;
        diamondMesh.position.y = 1.9 + Math.sin(now * 0.0035) * 0.65;
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected HTML 3D pins in DOM without React re-render overhead
      for (const lm of CAMPUS_LANDMARKS) {
        const pinEl = pinRefs.current[lm.id];
        if (!pinEl) continue;
        proj.set(lm.position[0], lm.pinHeight, lm.position[2]);
        proj.project(camera);
        const sx = (proj.x * 0.5 + 0.5) * width;
        const sy = (-proj.y * 0.5 + 0.5) * height;
        if (proj.z > 1 || sx < 44 || sx > width - 64 || sy < 64 || sy > height - 12) {
          pinEl.style.opacity = '0';
          pinEl.style.pointerEvents = 'none';
        } else {
          pinEl.style.opacity = '1';
          pinEl.style.pointerEvents = 'auto';
          pinEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -115%)`;
        }
      }

      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(canvas);
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      controls.removeEventListener('start', onUserInteract);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      mixer?.stopAllAction();
      if (campusRoot) {
        campusRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const mat of mats) mat.dispose();
          }
        });
      }
      trackDisposables.forEach((d) => d.dispose());
      renderer.dispose();
      orbitRef.current = null;
      cameraObjRef.current = null;
      beaconRef.current = null;
    };
  }, [viewMode, webglError, isStatic]);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${KIT_COORDS.lat},${KIT_COORDS.lng}`;

  return (
    <section
      id="campus-map"
      ref={sectionRef}
      className="campus-map-section"
      aria-label="KIT 3D Campus Map"
    >
      <div className="campus-container">
        <header className="campus-header">
          <p className="campus-eyebrow">
            {KIT_COORDS.address} · 10.9992° N, 77.0842° E
          </p>
          <h2
            className={`campus-title${rolled ? ' is-rolled' : ''}`}
            tabIndex={0}
            aria-label="CAMPUS 3D MAP"
          >
            {MAP_TITLE_WORDS.map(({ word, offset }) => (
              <span className="m-roll-word" key={word} aria-hidden="true">
                {word.split('').map((char, idx) => (
                  <span
                    className="m-roll-char"
                    key={`${word}-${idx}`}
                    style={{ '--char-i': offset + idx } as CSSProperties}
                  >
                    <span className="m-roll-track">
                      <span className="m-roll-face m-roll-face--top">{char}</span>
                      <span className="m-roll-face m-roll-face--bot">{char}</span>
                    </span>
                  </span>
                ))}
              </span>
            ))}
          </h2>
          <p className="campus-lead">
            Explore the full 3D KIT Coimbatore Blender campus—now featuring North Block, AICTE
            Lab, West Cricket Ground, East Highway Gate, building interiors, and a guided
            12-zone drive tour.
          </p>
        </header>

        <div className="campus-controls-bar">
          <div className="campus-mode-switch" role="tablist" aria-label="Campus view mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '3d'}
              className={`campus-mode-btn${viewMode === '3d' ? ' is-active' : ''}`}
              onClick={() => setViewMode('3d')}
            >
              3D Campus Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'tour'}
              className={`campus-mode-btn${viewMode === 'tour' ? ' is-active' : ''}`}
              onClick={() => setViewMode('tour')}
            >
              360° Virtual Tour
            </button>
          </div>

          {viewMode === '3d' && (
            <div className="campus-filter-row" role="tablist" aria-label="Filter campus zones">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={`campus-filter-btn${filter === f.id ? ' is-active' : ''}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <div className="campus-pills-scroll" aria-label="Campus landmarks">
            {visibleLandmarks.map((lm) => {
              const selected = lm.id === selectedId && (viewMode === 'tour' || !isAerial);
              return (
                <button
                  key={lm.id}
                  type="button"
                  className={`campus-pill${selected ? ' is-selected' : ''}`}
                  onClick={() => {
                    if (viewMode === 'tour') {
                      setSelectedId(lm.id);
                    } else {
                      flyToLandmark(lm);
                    }
                  }}
                >
                  <span className="campus-pill-code">{lm.code}</span>
                  <span>{lm.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="campus-stage-shell">
          <div ref={wrapRef} className="campus-canvas-wrap">
            {viewMode === 'tour' ? (
              <div className="campus-tour-wrap">
                <div className="campus-tour-loading" aria-hidden="true">
                  Loading Official KIT 360° Virtual Tour…
                </div>
                <iframe
                  className="campus-tour-iframe"
                  src={KIT_COORDS.virtualTourEmbedUrl}
                  title="KIT Coimbatore Official 360° Interactive Virtual Tour"
                  allow="vr; xr-spatial-tracking; gyroscope; accelerometer; fullscreen; magnetometer"
                  allowFullScreen
                />
              </div>
            ) : webglError ? (
              <div className="campus-webgl-fallback">
                <p>Interactive 3D map requires WebGL. Switch to the 360° Virtual Tour tab above.</p>
                <MagneticButton onClick={() => setViewMode('tour')}>
                  Switch to 360° Virtual Tour →
                </MagneticButton>
              </div>
            ) : (
              <>
                <canvas
                  ref={canvasRef}
                  className="campus-canvas"
                  aria-label="3D interactive Blender map of KIT Coimbatore campus"
                />

                {!modelReady && (
                  <div className="campus-model-loader" role="status" aria-live="polite">
                    <span className="campus-loader-label">
                      {modelError ?? `Loading 3D Campus Model… ${loadProgress}%`}
                    </span>
                    {!modelError && (
                      <div className="campus-loader-bar">
                        <div
                          className="campus-loader-fill"
                          style={{ width: `${loadProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="campus-pins-layer">
                  {visibleLandmarks.map((lm) => (
                    <button
                      key={lm.id}
                      ref={(el) => {
                        pinRefs.current[lm.id] = el;
                      }}
                      type="button"
                      className={`campus-pin${lm.id === selectedId ? ' is-active' : ''}`}
                      onClick={() => flyToLandmark(lm)}
                    >
                      <span className="campus-pin-num">{lm.code}</span>
                      <span>{lm.shortName}</span>
                    </button>
                  ))}
                </div>

                <div className="campus-hud-top">
                  <div className="campus-hud-hint">
                    <span
                      className={`campus-hud-dot${isDriving && !isStatic ? ' is-live' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isDriving && !isStatic
                        ? `Driving All Areas · ${activeLandmark.code} ${activeLandmark.shortName}`
                        : 'Drag orbit · Scroll zoom · Click any building'}
                    </span>
                  </div>
                  <div className="campus-hud-actions">
                    {!isStatic && (
                      <MagneticButton
                        variant={isDriving ? 'primary' : 'secondary'}
                        onClick={toggleDriveTour}
                      >
                        {isDriving ? 'Pause Drive' : 'Drive All Areas'}
                      </MagneticButton>
                    )}
                    <MagneticButton variant="secondary" onClick={resetAerialView}>
                      Aerial View
                    </MagneticButton>
                    <MagneticButton onClick={handleNextStop}>
                      Next Stop <span aria-hidden="true">→</span>
                    </MagneticButton>
                  </div>
                </div>
              </>
            )}
          </div>

          <aside className="campus-inspector" aria-label="Selected building details">
            <div>
              <div className="campus-inspector-top">
                <span className="campus-zone-tag">{activeLandmark.categoryLabel}</span>
                <span className="campus-code-tag">
                  ZONE {activeLandmark.code} / {TOTAL_ZONES}
                </span>
              </div>

              <h3 className="campus-landmark-title">{activeLandmark.name}</h3>
              <p className="campus-fest-role">{activeLandmark.festRole}</p>
              <p className="campus-landmark-desc">{activeLandmark.description}</p>

              <ul className="campus-highlights">
                {activeLandmark.highlights.map((hi) => (
                  <li key={hi}>
                    <span className="campus-hi-dot" aria-hidden="true" />
                    <span>{hi}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="campus-inspector-foot">
              <p className="campus-address">KIT Coimbatore · 3D Blender Campus Tour</p>
              {viewMode === 'tour' ? (
                <MagneticButton onClick={() => flyToLandmark(activeLandmark)}>
                  Inspect in 3D Map <span aria-hidden="true">→</span>
                </MagneticButton>
              ) : (
                <MagneticButton onClick={() => setViewMode('tour')}>
                  Open 360° Virtual Tour <span aria-hidden="true">→</span>
                </MagneticButton>
              )}
              <MagneticButton
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
              >
                Directions on Google Maps <span aria-hidden="true">↗</span>
              </MagneticButton>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
