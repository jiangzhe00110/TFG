"use client";
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Button, Card, Flex, Input, List, Space, Tag, message, Select, Typography, Avatar } from 'antd';
import { useRouter } from 'next/navigation';

type Topic = { id: string; title: string; description: string; tags?: string[]; status?: string };
type Supervisor = { id: string; name?: string; photoUrl?: string; researchAreas?: string[] };
type AdminArea = { supervisorId: string; supervisorName?: string; supervisorEmail: string; area: string };

export default function TopicsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Topic[]>([]);
  const [msgApi, contextHolder] = message.useMessage();
  const [areas, setAreas] = useState<string[]>([]);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [supers, setSupers] = useState<Supervisor[]>([]);
  const [selectedSup, setSelectedSup] = useState<string | null>(null);
  const [intro, setIntro] = useState('');
  const studentId = typeof window !== 'undefined' ? (localStorage.getItem('userId') || '') : '';
  const [status, setStatus] = useState<any>(null);
  const role = typeof window !== 'undefined' ? (localStorage.getItem('role') || 'STUDENT') : 'STUDENT';
  const isAdmin = role === 'ADMIN';
  const [adminAreas, setAdminAreas] = useState<AdminArea[]>([]);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const loadAdminAreas = async (q = '') => {
    setAdminLoading(true);
    try {
      const res = await api.get<AdminArea[]>(`/admin/research-areas?q=${encodeURIComponent(q)}`);
      setAdminAreas(res || []);
    } catch (e) {
      setAdminAreas([]);
    } finally {
      setAdminLoading(false);
    }
  };

  const deleteAdminArea = async (item: AdminArea) => {
    try {
      await api.delete(`/admin/research-areas?supervisorId=${encodeURIComponent(item.supervisorId)}&area=${encodeURIComponent(item.area)}`);
      msgApi.success('Linea eliminada');
      loadAdminAreas(adminSearch);
    } catch (e: any) {
      msgApi.error(e?.message || 'No se pudo eliminar');
    }
  };

  // Guard: redirect to homepage if no token
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      router.replace('/');
    }
  }, [router]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items?: Topic[]; total?: number }>(`/topics?query=${encodeURIComponent(query)}`);
      setItems(res.items || []);
    } catch (e: any) {
      // 后端当前返回空占位
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (!isAdmin) {
      api.get<{items:string[]}>(`/profiles/meta/research-areas/all`).then((res)=>setAreas(res.items||[])).catch(()=>{});
      if (studentId) api.get(`/applications/latest?studentId=${encodeURIComponent(studentId)}`).then(setStatus).catch(()=>{});
    } else {
      loadAdminAreas();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(()=>{
    if (isAdmin) return;
    if (selectedArea) {
      api.get<{items:Supervisor[]}>(`/profiles?area=${encodeURIComponent(selectedArea)}`)
        .then((r)=>setSupers(r.items||[]))
        .catch(()=>setSupers([]));
    } else {
      setSupers([]);
    }
  },[selectedArea, isAdmin]);

  const submitApplication = async () => {
    try{
      if (!studentId) return msgApi.error('Inicie sesión');
      if (!selectedArea || !selectedSup) return msgApi.error('Seleccione línea de investigación y director');
      const body = { studentId, supervisorId: selectedSup, researchArea: selectedArea, intro };
      const res = await api.post('/applications', body);
      setStatus(res);
      msgApi.success('Solicitud enviada');
    }catch(e:any){ msgApi.error(e.message||'Error al enviar'); }
  };

  const resetIfRejected = async () => {
    try{
      await api.post(`/applications/reset-by-student/${encodeURIComponent(studentId)}`);
      setStatus(null);
    }catch(e){ /* ignore */ }
  };

  if (isAdmin) {
    return (
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {contextHolder}
        <Card title="Todas las líneas de investigación">
          <Input.Search
            placeholder="Buscar por línea o profesor"
            allowClear
            value={adminSearch}
            onChange={(e)=>setAdminSearch(e.target.value)}
            onSearch={(v)=>loadAdminAreas(v)}
            style={{ maxWidth: 420, marginBottom: 12 }}
          />
          <List
            loading={adminLoading}
            dataSource={adminAreas}
            renderItem={(a)=>(
              <List.Item actions={[<Button key="delete" type="link" danger onClick={()=>deleteAdminArea(a)}>Eliminar</Button>]}>
                <List.Item.Meta title={a.area} description={`Profesor: ${a.supervisorName || '(Sin nombre)'} · ${a.supervisorEmail}`} />
              </List.Item>
            )}
          />
        </Card>
      </Space>
    );
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {contextHolder}
      {status && (
        <Card>
          {status.status === 'PENDING' && (
            <Typography.Text>
              Estado: En espera de respuesta del director {status.supervisorName || '(sin nombre)'} ({status.supervisorId})
            </Typography.Text>
          )}
          {status.status === 'APPROVED' && (
            <Typography.Text type="success">
              Aceptado. Director: {status.supervisorName || '(sin nombre)'} ({status.supervisorId}) · Línea: {status.researchArea || 'n/d'}
            </Typography.Text>
          )}
          {status.status === 'REJECTED' && (
            <Space direction="vertical">
              <Typography.Text type="danger">Rechazado. Motivo: {status.reason || 'Sin motivo'}</Typography.Text>
              <Button onClick={resetIfRejected}>Aceptar</Button>
            </Space>
          )}
        </Card>
      )}
      {!status || status.status === 'REJECTED' ? (
        <>
          <Card title="Línea de investigación">
            <Select
              placeholder="Seleccione línea"
              style={{ width: 360 }}
              options={areas.map((a)=>({value:a,label:a}))}
              value={selectedArea||undefined}
              onChange={(v)=>setSelectedArea(v)}
            />
          </Card>
          <Card title="Directores disponibles">
            <List
              dataSource={supers}
              renderItem={(s)=>(
                <List.Item onClick={()=>setSelectedSup(s.id)} style={{ cursor:'pointer', background: selectedSup===s.id?'#e6f4ff':'transparent' }}>
                  <List.Item.Meta avatar={<Avatar src={s.photoUrl} />} title={s.name||s.id} description={(s.researchAreas||[]).join(', ')} />
                </List.Item>
              )}
            />
            <Input.TextArea placeholder="Introducción" value={intro} onChange={(e)=>setIntro(e.target.value)} style={{ marginTop: 12 }} />
            <Button type="primary" onClick={submitApplication} disabled={!selectedArea||!selectedSup}>Enviar solicitud</Button>
          </Card>
        </>
      ) : null}
      <Flex gap={8}>
        <Input.Search
          placeholder="Buscar temas"
          allowClear
          enterButton
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onSearch={fetchData}
          style={{ maxWidth: 420 }}
        />
        <Button onClick={fetchData}>Actualizar</Button>
      </Flex>
      <List
        loading={loading}
        dataSource={items}
        renderItem={(t) => (
          <List.Item>
            <Card title={t.title} style={{ width: '100%' }}>
              <Space direction="vertical">
                <div>{t.description}</div>
                <div>
                  {(t.tags || []).map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </div>
              </Space>
            </Card>
          </List.Item>
        )}
      />
    </Space>
  );
}
