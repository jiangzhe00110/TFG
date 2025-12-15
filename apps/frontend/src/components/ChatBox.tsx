"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, Input, Button, List, Typography, Space, message, Empty, Spin } from 'antd';
import { io, Socket } from 'socket.io-client';
import { api } from '../lib/api';

function isLoggedIn() {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('accessToken');
}

type ThreadSummary = {
  id: string;
  studentId: string;
  studentName?: string;
  supervisorId: string;
  supervisorName?: string;
  studentPhotoUrl?: string | null;
  supervisorPhotoUrl?: string | null;
};

type ChatMessage = {
  id: string;
  threadId: string;
  senderId: string;
  senderName?: string;
  text: string;
  createdAt: string;
};

export default function ChatBox({ onClose }: { onClose?: () => void }) {
  const [enabled, setEnabled] = useState(false);
  const [role, setRole] = useState<'STUDENT' | 'SUPERVISOR' | 'ADMIN'>('STUDENT');
  const [thread, setThread] = useState<ThreadSummary | null>(null);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [joined, setJoined] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [search, setSearch] = useState('');
  const [msgApi, contextHolder] = message.useMessage();
  const socketRef = useRef<Socket | null>(null);
  const currentThreadRef = useRef<string | null>(null);

  const userId = useMemo(() => (typeof window !== 'undefined' ? localStorage.getItem('userId') || '' : ''), []);

  useEffect(() => {
    if (!isLoggedIn()) {
      setInfo('Inicie sesión para usar el chat.');
      return;
    }
    setInfo(null);
    const storedRole = (typeof window !== 'undefined' ? (localStorage.getItem('role') as 'STUDENT' | 'SUPERVISOR' | 'ADMIN' | null) : null) || 'STUDENT';
    setRole(storedRole);
    const isLocalDev = typeof window !== 'undefined' && window.location.port === '3000';
    const socketBase = isLocalDev ? 'http://127.0.0.1:3001' : undefined;
    const s = io(socketBase ?? '', { withCredentials: true, path: '/api/socket.io' });
    socketRef.current = s;
    setEnabled(true);
    s.on('chat:message', (msg: ChatMessage) => {
      if (currentThreadRef.current === msg.threadId) {
        setMessages((prev) => [...prev, msg]);
      }
    });
    s.on('chat:history', (payload: { threadId: string; messages: ChatMessage[] }) => {
      if (currentThreadRef.current === payload.threadId) {
        setMessages(payload.messages || []);
      }
    });
    s.on('chat:joined', () => setJoined(true));
    s.on('chat:left', () => setJoined(false));
    s.on('chat:error', (err: any) => msgApi.error(err?.message || 'Error en el chat'));
    return () => {
      s.disconnect();
    };
  }, [msgApi]);

  useEffect(() => {
    currentThreadRef.current = thread?.id || null;
  }, [thread]);

  const loadStudentThread = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.get<ThreadSummary | null>(`/chat/threads/student/${encodeURIComponent(userId)}`);
      if (!res) {
        setInfo('Selecciona primero un director y espera la aprobación para chatear.');
        setThread(null);
        setMessages([]);
      } else {
        setInfo(null);
        setThread(res);
      }
    } catch (e) {
      setInfo('No pudimos cargar tus conversaciones todavía.');
    }
  }, [userId]);

  const loadSupervisorThreads = useCallback(async (query = '') => {
    if (!userId) return;
    setLoadingThreads(true);
    try {
      const res = await api.get<{ items: ThreadSummary[] }>(`/chat/threads/supervisor/${encodeURIComponent(userId)}?q=${encodeURIComponent(query)}`);
      const items = res.items || [];
      setThreads(items);
      setThread((prev) => {
        if (!items.length) return null;
        if (!prev) return items[0];
        const stillExists = items.find((t) => t.id === prev.id);
        return stillExists ? prev : items[0];
      });
    } catch (e) {
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!enabled || !userId) return;
    if (role === 'STUDENT') {
      loadStudentThread();
    } else if (role === 'SUPERVISOR') {
      loadSupervisorThreads(search);
    }
  }, [enabled, userId, role, loadStudentThread, loadSupervisorThreads, search]);

  useEffect(() => {
    if (!socketRef.current || !thread || !userId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        const history = await api.get<ChatMessage[]>(`/chat/threads/${encodeURIComponent(thread.id)}/messages`);
        if (!cancelled) {
          setMessages(history || []);
          socketRef.current?.emit('chat:join', { threadId: thread.id, userId });
        }
      } catch (e) {
        if (!cancelled) {
          setMessages([]);
          msgApi.error('No se pudo cargar el historial de chat');
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    };
    fetchMessages();
    return () => {
      cancelled = true;
      socketRef.current?.emit('chat:leave', { threadId: thread.id });
    };
  }, [thread, userId, msgApi]);

  const send = () => {
    if (!socketRef.current || !text.trim() || !thread) return;
    socketRef.current.emit('chat:message', { threadId: thread.id, senderId: userId, text: text.trim() });
    setText('');
  };

  useEffect(() => {
    if (role === 'ADMIN') {
      setInfo('El chat está disponible solo para estudiantes y directores.');
    } else if (info === 'El chat está disponible solo para estudiantes y directores.') {
      setInfo(null);
    }
  }, [role, info]);

  const disabled = !thread || !!info || role === 'ADMIN';

  return (
    <div style={{ position: 'fixed', right: 24, bottom: 24, width: 360, zIndex: 200 }}>
      {contextHolder}
      <Card
        title="Chat"
        size="small"
        extra={<Button size="small" onClick={onClose}>Cerrar</Button>}
        bodyStyle={{ maxHeight: 420, overflow: 'auto' }}
      >
        {info && <Typography.Text type="warning">{info}</Typography.Text>}
        {!info && (
          <Space direction="vertical" style={{ width: '100%' }}>
            {role === 'SUPERVISOR' && (
              <>
                <Input.Search
                  value={search}
                  allowClear
                  placeholder="Buscar estudiante"
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (!e.target.value) loadSupervisorThreads('');
                  }}
                  onSearch={(v) => loadSupervisorThreads(v)}
                  style={{ marginBottom: 8 }}
                />
                {loadingThreads ? (
                  <Spin />
                ) : threads.length === 0 ? (
                  <Empty description="Sin estudiantes aceptados" />
                ) : (
                  <List
                    size="small"
                    dataSource={threads}
                    renderItem={(t) => (
                      <List.Item
                        onClick={() => setThread(t)}
                        style={{ cursor: 'pointer', background: thread?.id === t.id ? '#e6f4ff' : undefined }}
                      >
                        <List.Item.Meta
                          title={t.studentName || t.studentId}
                          description={`Con ${t.supervisorName || 'usted'}`}
                        />
                      </List.Item>
                    )}
                  />
                )}
              </>
            )}

            {thread && (
              <>
                <Typography.Text type="secondary">
                  Conversación entre {thread.studentName || thread.studentId} y {thread.supervisorName || thread.supervisorId}
                </Typography.Text>
                {loadingMessages ? (
                  <Spin />
                ) : (
                  <List
                    size="small"
                    dataSource={messages}
                    renderItem={(m) => (
                      <List.Item>
                        <div>
                          <Typography.Text strong>{m.senderName || m.senderId}</Typography.Text>
                          <Typography.Text style={{ marginLeft: 8 }} type="secondary">
                            {new Date(m.createdAt).toLocaleString()}
                          </Typography.Text>
                          <div>{m.text}</div>
                        </div>
                      </List.Item>
                    )}
                  />
                )}
                <Input.TextArea rows={2} value={text} onChange={(e) => setText(e.target.value)} disabled={disabled || !joined} />
                <Button type="primary" block style={{ marginTop: 8 }} onClick={send} disabled={disabled || !joined}>
                  Enviar
                </Button>
              </>
            )}
            {!thread && !info && role !== 'SUPERVISOR' && <Empty description="Sin conversación" />}
          </Space>
        )}
      </Card>
    </div>
  );
}
