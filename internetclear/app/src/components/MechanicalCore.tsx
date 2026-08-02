import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

export default function MechanicalCore() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const ringsRef = useRef<THREE.Mesh[]>([]);
  const coreRef = useRef<THREE.Mesh | null>(null);
  const animRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const timeRef = useRef(0);

  const securityLevel = useStore((s) => s.securityLevel);
  const mouseX = useStore((s) => s.mouseX);
  const mouseY = useStore((s) => s.mouseY);

  const securityColor = useMemo(() => {
    const t = securityLevel / 100;
    const r = Math.round(220 * (1 - t) + 0 * t);
    const g = Math.round(50 * (1 - t) + 113 * t);
    const b = Math.round(50 * (1 - t) + 227 * t);
    return new THREE.Color(`rgb(${r}, ${g}, ${b})`);
  }, [securityLevel]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.z = 6;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    // 6个同心圆环 — 浅色背景适配版
    const ringConfigs = [
      { radius: 2.0, tube: 0.035, speed: 0.3, axis: [0, 1, 0.3] },
      { radius: 1.7, tube: 0.03, speed: -0.5, axis: [0.5, 1, 0] },
      { radius: 1.4, tube: 0.025, speed: 0.7, axis: [0, 0.3, 1] },
      { radius: 1.1, tube: 0.022, speed: -0.9, axis: [1, 0, 0.5] },
      { radius: 0.8, tube: 0.018, speed: 1.1, axis: [0.3, 1, 0.3] },
      { radius: 0.5, tube: 0.015, speed: -1.3, axis: [1, 0.3, 0] },
    ];

    const rings: THREE.Mesh[] = [];
    ringConfigs.forEach((config) => {
      const geometry = new THREE.TorusGeometry(config.radius, config.tube, 16, 80);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x444444,
        metalness: 0.85,
        roughness: 0.15,
        emissive: 0x0071E3,
        emissiveIntensity: 0.08,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(geometry, material);

      const axis = new THREE.Vector3(...(config.axis as [number, number, number])).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
      ring.applyQuaternion(quaternion);

      ring.userData = { speed: config.speed, axis };
      group.add(ring);
      rings.push(ring);
    });
    ringsRef.current = rings;

    // 中心能量球 — 蓝色主题
    const coreGeometry = new THREE.IcosahedronGeometry(0.25, 4);
    const coreMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x0071E3) },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          vec3 pos = position;
          float pulse = sin(uTime * 3.0) * 0.03;
          pos += normal * pulse;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float noise = sin(vPosition.x * 10.0 + uTime) * sin(vPosition.y * 10.0 + uTime) * sin(vPosition.z * 10.0 + uTime);
          float fresnel = pow(1.0 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
          vec3 color = uColor * (0.8 + noise * 0.2) * uIntensity;
          float alpha = 0.5 + fresnel * 0.5;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    group.add(core);
    coreRef.current = core;

    // 内部发光点光源 — 蓝色
    const pointLight = new THREE.PointLight(0x0071E3, 1.5, 8);
    pointLight.position.set(0, 0, 0);
    group.add(pointLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(5, 5, 5);
    scene.add(dirLight);

    // 补光 — 让浅色背景下金属更明显
    const fillLight = new THREE.DirectionalLight(0xddeeff, 0.3);
    fillLight.position.set(-3, -2, 4);
    scene.add(fillLight);

    const animate = () => {
      timeRef.current += 0.01;

      ringsRef.current.forEach((ring) => {
        const speed = ring.userData.speed * (1 + securityLevel / 200);
        const axis = ring.userData.axis as THREE.Vector3;
        ring.rotateOnAxis(axis, speed * 0.01);
      });

      if (coreRef.current) {
        const mat = coreRef.current.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = timeRef.current;
        mat.uniforms.uColor.value = securityColor;
        mat.uniforms.uIntensity.value = 0.8 + (securityLevel / 100) * 0.5;
      }

      mouseRef.current.x += (mouseX - mouseRef.current.x) * 0.05;
      mouseRef.current.y += (mouseY - mouseRef.current.y) * 0.05;

      if (groupRef.current) {
        groupRef.current.rotation.x = (mouseRef.current.y - 0.5) * 0.3;
        groupRef.current.rotation.y = (mouseRef.current.x - 0.5) * 0.5;
      }

      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      coreGeometry.dispose();
      coreMaterial.dispose();
      rings.forEach((r) => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        top: '52px',
        left: '340px',
        right: '0',
        bottom: '180px',
        zIndex: 20,
        pointerEvents: 'none',
      }}
    />
  );
}
