import React from 'react';
import '../styles/globals.css';
import 'antd/dist/reset.css';
import ClientRoot from '../components/ClientRoot';

export const metadata = {
  title: 'Sistema de Gestión de Tesis',
  description: 'Sistema de selección de temas y gestión de progreso',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ClientRoot>{children}</ClientRoot>
      </body>
    </html>
  );
}
