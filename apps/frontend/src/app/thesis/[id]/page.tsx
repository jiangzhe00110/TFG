"use client";
import { useParams } from 'next/navigation';
import { Card, Space, Timeline, Typography, Upload, Button, message } from 'antd';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { api } from '../../../lib/api';

export default function ThesisDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [msg, ctx] = message.useMessage();

  const onBeforeUpload = (file: File) => {
    const max = 50 * 1024 * 1024; // 50MB
    if (file.size > max) {
      msg.error('El archivo supera 50MB');
      return Upload.LIST_IGNORE;
    }
    return true;
  };

  const customRequest = async (options: any) => {
    const { file, onSuccess, onError } = options;
    try {
      const { url } = await api.post<{ url: string }>(`/theses/${id}/submissions/upload-url`, { fileKey: file.name });
      await fetch(url, { method: 'PUT', body: file });
      setLastKey(file.name);
      msg.success('Subido');
      onSuccess({}, file);
    } catch (e: any) {
      msg.error(e.message || 'Fallo al subir');
      onError(e);
    }
  };

  const downloadLast = async () => {
    if (!lastKey) return;
    try {
      const { url } = await api.get<{ url: string }>(`/theses/${id}/submissions/${encodeURIComponent(lastKey)}/download-url`);
      window.open(url, '_blank');
    } catch (e: any) {
      msg.error(e.message || 'Fallo al descargar');
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {ctx}
      <Typography.Title level={3}>Detalle de tesis #{id}</Typography.Title>
      <Card title="Línea de tiempo de etapas (ejemplo)">
        <Timeline
          items={[
            { children: 'PROPOSAL - Propuesta presentada' },
            { children: 'MIDTERM - Revisión intermedia' },
            { children: 'REVIEW - Revisión' },
            { children: 'DEFENSE - Defensa' },
            { children: 'ARCHIVED - Archivado' },
          ]}
        />
      </Card>
      <Card title="Subidas y descargas">
        <Upload beforeUpload={onBeforeUpload} customRequest={customRequest} showUploadList={false}>
          <Button icon={<UploadOutlined />}>Subir archivo (≤ 50MB)</Button>
        </Upload>
        {lastKey && (
          <Button style={{ marginLeft: 12 }} icon={<DownloadOutlined />} onClick={downloadLast}>
            Descargar último
          </Button>
        )}
      </Card>
    </Space>
  );
}
