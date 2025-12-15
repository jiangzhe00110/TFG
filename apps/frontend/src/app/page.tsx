"use client";
import { Button, Typography, Space } from 'antd';
import { useEffect, useRef } from 'react';
declare const window: any;

export default function Page() {
  const vantaRef = useRef<HTMLDivElement | null>(null);
  const vantaInstance = useRef<any>(null);

  useEffect(() => {
    document.body.classList.add('full-bleed');
    const loadScript = (src: string) =>
      new Promise<void>((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.head.appendChild(s);
      });
    (async () => {
      try {
        await loadScript('https://cdn.jsdelivr.net/npm/three@0.134.0/build/three.min.js');
        await loadScript('https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.globe.min.js');
        if (!window.VANTA || !vantaRef.current) return;
        vantaInstance.current = window.VANTA.GLOBE({
          el: vantaRef.current,
          THREE: window.THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          scale: 1.0,
          scaleMobile: 1.0,
          color: 0x1e90ff,
          color2: 0x00e5ff,
          backgroundColor: 0x0b1220,
        });
      } catch (e) {
        // ignore animation load failure
      }
    })();
    return () => {
      document.body.classList.remove('full-bleed');
      if (vantaInstance.current && typeof vantaInstance.current.destroy === 'function') {
        vantaInstance.current.destroy();
      }
      vantaInstance.current = null;
    };
  }, []);

  return (
    <div style={{ position: 'relative', minHeight: 'calc(100vh - 64px)' }}>
      <div ref={vantaRef} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 64px)' }}>
        <Space direction="vertical" size="large" style={{ textAlign: 'center' }}>
          <Typography.Title level={2} style={{ color: '#fff', textAlign: 'center' }}>Sistema de Gestión de Tesis</Typography.Title>
          <Button type="primary" href="/login" style={{ alignSelf: 'center' }}>Entrar al sistema</Button>
        </Space>
      </div>
    </div>
  );
}
