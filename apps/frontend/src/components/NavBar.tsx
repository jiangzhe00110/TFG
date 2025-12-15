"use client";
import Link from 'next/link';
import { Layout, Menu, Button, Avatar, Dropdown, Tooltip } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';

export function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [logged, setLogged] = useState(false);
  const [role, setRole] = useState<'STUDENT' | 'SUPERVISOR' | 'ADMIN' | 'GUEST'>('GUEST');

  useEffect(() => {
    const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('accessToken');
    setLogged(hasToken);
    if (typeof window !== 'undefined') {
      const storedRole = (localStorage.getItem('role') as 'STUDENT' | 'SUPERVISOR' | 'ADMIN' | null) || 'STUDENT';
      setRole(storedRole);
    }
  }, [pathname]);

  const menuItems = useMemo(() => {
    if (logged) {
      const items = [] as { key: string; label: ReactNode }[];
      if (role !== 'SUPERVISOR') {
        items.push({ key: '/topics', label: <Link href="/topics">Temas</Link> });
      }
      items.push({ key: '/dashboard', label: <Link href="/dashboard">Panel</Link> });
      return items;
    }
    return [{ key: '/', label: <Link href="/">Inicio</Link> }];
  }, [logged, role]);

  const selected = menuItems.find((i) => pathname === i.key) ? [pathname] : [];

  const onLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    router.push('/');
  };

  const [chatOpen, setChatOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    // 读取头像 URL（若已登录）
    if (!logged) { setAvatarUrl(undefined); return; }
    const id = typeof window !== 'undefined' ? localStorage.getItem('userId') || '' : '';
    if (!id) return;
    api.get<any>(`/profiles/${encodeURIComponent(id)}`)
      .then((p) => {
        const url = p?.photoUrl as string | undefined;
        // 允许后端代理URL（/api/profiles/:id/avatar/view）或直链
        const ok = !!url && (url.startsWith('/api/profiles/') || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url));
        setAvatarUrl(ok ? url : undefined);
      })
      .catch(() => setAvatarUrl(undefined));
  }, [logged, pathname]);
  return (
    <Layout.Header style={{ position: 'sticky', top: 0, zIndex: 100, padding: 0 }}>
      <div style={{ float: 'left', color: '#fff', fontWeight: 600, padding: '0 16px' }}>
        Thesis System
      </div>
      <Menu
        theme="dark"
        mode="horizontal"
        selectable
        selectedKeys={selected}
        items={menuItems}
        style={{ minWidth: 300, flex: 1 }}
      />
      {logged && (
        <div style={{ float: 'right', paddingRight: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
          <Dropdown
            trigger={["hover"]}
            menu={{
              items: [
                { key: 'profile', label: <a href="/profile">Perfil</a> },
              ],
            }}
          >
            <Tooltip title="Perfil">
              <Avatar
                style={{ background: '#1677ff', cursor: 'pointer' }}
                onClick={() => router.push('/profile')}
                src={avatarUrl}
              >
                {(typeof window !== 'undefined' ? (localStorage.getItem('userId') || 'U') : 'U').charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          </Dropdown>
          <Button onClick={()=>{ const next=!chatOpen; setChatOpen(next); window.dispatchEvent(new CustomEvent('chat-toggle',{detail:next})); }}>{chatOpen?'Cerrar chat':'Abrir chat'}</Button>
          <Button onClick={onLogout}>Cerrar sesión</Button>
        </div>
      )}
      {/* Chat mount point */}
      {chatOpen && <div id="chat-anchor" />}
    </Layout.Header>
  );
}
