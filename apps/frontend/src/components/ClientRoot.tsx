"use client";
import { PropsWithChildren } from 'react';
import { ConfigProvider, App as AntApp, Layout } from 'antd';
import esES from 'antd/locale/es_ES';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { NavBar } from './NavBar';
import ChatBox from './ChatBox';
import { useEffect, useState } from 'react';

dayjs.locale('es');

export default function ClientRoot({ children }: PropsWithChildren) {
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const handler = (e: any) => setChatOpen(!!e.detail);
    window.addEventListener('chat-toggle', handler);
    window.addEventListener('chat-close', () => setChatOpen(false));
    return () => {
      window.removeEventListener('chat-toggle', handler);
      window.removeEventListener('chat-close', () => setChatOpen(false));
    };
  }, []);
  return (
    <ConfigProvider locale={esES}>
      <AntApp>
        <Layout style={{ minHeight: '100vh' }}>
          <NavBar />
          <Layout.Content style={{ padding: 24 }}>{children}</Layout.Content>
          {/* 将 ChatBox 渲染到导航插入点（如果存在）以便跟随开关 */}
          <div id="chat-root">
            {chatOpen && <ChatBox onClose={() => window.dispatchEvent(new CustomEvent('chat-close'))} />}
          </div>
        </Layout>
      </AntApp>
    </ConfigProvider>
  );
}
