"use client";
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { useEffect, useRef } from 'react';

declare const window: any;

export default function LoginPage() {
  const router = useRouter();
  const [msgApi, contextHolder] = message.useMessage();
  const vantaRef = useRef<HTMLDivElement | null>(null);
  const vantaInstance = useRef<any>(null);

  useEffect(() => {
    document.body.classList.add('full-bleed');
    if (!vantaRef.current) return;
    let cancelled = false;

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
        // three.js (compatible with Vanta)
        await loadScript('https://cdn.jsdelivr.net/npm/three@0.134.0/build/three.min.js');
        // vanta globe
        await loadScript('https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.globe.min.js');
        if (cancelled || !window.VANTA || !vantaRef.current) return;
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
        // 忽略动画加载失败，保证登录功能可用
        // console.warn(e);
      }
    })();

    return () => {
      document.body.classList.remove('full-bleed');
      cancelled = true;
      if (vantaInstance.current && typeof vantaInstance.current.destroy === 'function') {
        vantaInstance.current.destroy();
      }
      vantaInstance.current = null;
    };
  }, []);

  const onFinish = async (values: any) => {
    try {
      const res = await api.post<{ accessToken: string; refreshToken: string }>('/auth/login', values);
      localStorage.setItem('accessToken', res.accessToken);
      localStorage.setItem('refreshToken', res.refreshToken);
      localStorage.setItem('userId', values.email);
      // decode role from JWT
      try {
        const payload = JSON.parse(atob(res.accessToken.split('.')[1]));
        if (payload?.role) localStorage.setItem('role', payload.role);
      } catch (e) {
        // ignore
      }
      msgApi.success('登录成功');
      router.push('/dashboard');
    } catch (e: any) {
      msgApi.error(e.message || '登录失败');
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: 'calc(100vh - 64px)' }}>
      {/* 背景动画容器 */}
      <div ref={vantaRef} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />
      {/* 表单内容 */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 64px)' }}>
        {contextHolder}
        <Card title="Iniciar sesión" style={{ width: 360, background: 'rgba(255,255,255,0.9)' }}>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item name="email" label="Correo electrónico" rules={[{ required: true, type: 'email' }]}> 
            <Input placeholder="you@example.com" />
          </Form.Item>
          <Form.Item name="password" label="Contraseña" rules={[{ required: true }]}> 
            <Input.Password />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Iniciar sesión
            </Button>
          </Form.Item>
          <Typography.Link href="/register">¿No tienes cuenta? Regístrate</Typography.Link>
        </Form>
      </Card>
      </div>
    </div>
  );
}
