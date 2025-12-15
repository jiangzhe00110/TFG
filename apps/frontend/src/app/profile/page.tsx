"use client";
import { useEffect } from 'react';
import { Card, Form, Input, InputNumber, Button, message, Select, Avatar, Typography, Upload } from 'antd';
import type { UploadProps } from 'antd';
import { api } from '../../lib/api';
import { useRouter } from 'next/navigation';

function userId() { return typeof window !== 'undefined' ? localStorage.getItem('userId') || '' : ''; }
function role() { return typeof window !== 'undefined' ? (localStorage.getItem('role') as any) || 'STUDENT' : 'STUDENT'; }

export default function ProfilePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [msg, ctx] = message.useMessage();

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) { router.replace('/'); return; }
    const id = userId();
    if (!id) return;
    api.get<any>(`/profiles/${encodeURIComponent(id)}`).then((p) => {
      form.setFieldsValue({ role: role(), ...p });
    }).catch(() => {});
  }, [form, router]);

  const onFinish = async (values: any) => {
    try {
      const id = userId();
      await api.put(`/profiles/${encodeURIComponent(id)}`, values);
      msg.success('Guardado');
    } catch (e: any) {
      msg.error(e.message || 'Fallo al guardar');
    }
  };

  const onUpload: UploadProps['customRequest'] = async (options) => {
    const { file, onError, onSuccess } = options as any;
    try {
      const id = userId();
      const formData = new FormData();
      formData.append('file', file as File);
      const uploadRes = await fetch(`/api/profiles/${encodeURIComponent(id)}/avatar/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!uploadRes.ok) {
        throw new Error(await uploadRes.text() || 'Fallo al subir');
      }
      const meta = await uploadRes.json();
      const viewUrl = `${meta.view}?ts=${Date.now()}`;
      await api.put(`/profiles/${encodeURIComponent(id)}`, { photoUrl: viewUrl });
      form.setFieldsValue({ photoUrl: viewUrl });
      msg.success('Avatar actualizado');
      onSuccess?.({}, file);
    } catch (e: any) {
      msg.error(e.message || 'Fallo al subir');
      onError?.(e);
    }
  };

  const r = role();
  const isStu = r === 'STUDENT';
  const isSup = r === 'SUPERVISOR';
  const isAdm = r === 'ADMIN';

  return (
    <div style={{ maxWidth: 720, margin: '24px auto' }}>
      {ctx}
      <Card title="Perfil">
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ role: r }}>
          <Form.Item name="role" label="Rol">
            <Select options={[{value:'STUDENT',label:'Estudiante'},{value:'SUPERVISOR',label:'Director'},{value:'ADMIN',label:'Administrador'}]} disabled />
          </Form.Item>
          <Form.Item name="name" label="Nombre"><Input /></Form.Item>
          <Form.Item name="photoUrl" label="Foto (URL)">
            <Input placeholder="Pegue aquí el enlace directo a la imagen (termina con .png/.jpg/.webp ...)"/>
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {() => {
              const url = form.getFieldValue('photoUrl');
              const looksImage = typeof url === 'string' && (url.startsWith('/api/profiles/') || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url));
              return (
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
                  <Avatar src={looksImage ? url : undefined} size={64}>
                    {(typeof window !== 'undefined' ? (localStorage.getItem('userId') || 'U') : 'U').charAt(0).toUpperCase()}
                  </Avatar>
                  <Typography.Text type={looksImage ? 'secondary' : 'danger'}>
                    {looksImage ? 'Vista previa' : 'Puedes pegar un enlace directo o usar el botón para subir desde tu equipo'}
                  </Typography.Text>
                </div>
              );
            }}
          </Form.Item>

          <Upload accept="image/*" showUploadList={false} customRequest={onUpload}>
            <Button>Subir avatar</Button>
          </Upload>

          {isStu && (
            <>
              <Form.Item name="major" label="Carrera / Especialidad"><Input /></Form.Item>
              <Form.Item name="credits" label="Créditos obtenidos"><InputNumber min={0} style={{width:'100%'}} /></Form.Item>
            </>
          )}

          {isSup && (
            <>
              <Form.Item name="courses" label="Cursos (separados por coma)"><Input /></Form.Item>
              <Form.Item name="researchAreas" label="Líneas de investigación (separadas por coma)"><Input /></Form.Item>
            </>
          )}

          {isAdm && (
            <Form.Item name="department" label="Departamento"><Input /></Form.Item>
          )}

          <Form.Item>
            <Button type="primary" htmlType="submit">Guardar</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
