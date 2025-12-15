"use client";
import dynamic from 'next/dynamic';
import { Avatar, Button, Card, Col, Input, List, Modal, Row, Statistic, Typography, Upload, message } from 'antd';
import { DownloadOutlined, MessageOutlined, UploadOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

type Role = 'STUDENT' | 'SUPERVISOR' | 'ADMIN';

type ApplicationItem = {
  id: string;
  studentId: string;
  studentName?: string;
  researchArea?: string;
  intro?: string;
};

type AcceptedItem = {
  applicationId: string;
  studentId: string;
  studentName?: string;
  studentPhotoUrl?: string;
  approvedAt?: string;
  researchArea?: string;
  stage?: string;
  thesisId?: string;
  lastSubmissionKey?: string;
  score?: number;
};

type AdminSupervisorItem = {
  id: string;
  email: string;
  name: string;
  courses: string[];
  researchAreas: string[];
};

type AdminStudentItem = {
  id: string;
  email: string;
  name: string;
  major: string;
  credits: number;
};

type AdminAssignmentItem = {
  id: string;
  approvedAt?: string;
  student: { id: string; name: string; email: string };
  supervisor: { id: string; name: string; email: string };
};

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
const STAGES = ['PROPOSAL', 'MIDTERM', 'REVIEW', 'DEFENSE', 'ARCHIVED'];

export default function DashboardPage() {
  const router = useRouter();
  const [messageApi, contextHolder] = message.useMessage();
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [thesisId, setThesisId] = useState('');
  const [pending, setPending] = useState<ApplicationItem[]>([]);
  const [accepted, setAccepted] = useState<AcceptedItem[]>([]);
  const [acceptedSearch, setAcceptedSearch] = useState('');
  const [acceptedLoading, setAcceptedLoading] = useState(false);
  const [sessionRole, setSessionRole] = useState<Role>('STUDENT');
  const [sessionUserId, setSessionUserId] = useState('');
  const [roleView, setRoleView] = useState<Role>('STUDENT');
  const [adminSupervisors, setAdminSupervisors] = useState<AdminSupervisorItem[]>([]);
  const [adminStudents, setAdminStudents] = useState<AdminStudentItem[]>([]);
  const [adminAssignments, setAdminAssignments] = useState<AdminAssignmentItem[]>([]);
  const [adminSearchSupervisor, setAdminSearchSupervisor] = useState('');
  const [adminSearchStudent, setAdminSearchStudent] = useState('');
  const [adminSearchAssignment, setAdminSearchAssignment] = useState('');
  const [adminLoadingSupervisor, setAdminLoadingSupervisor] = useState(false);
  const [adminLoadingStudent, setAdminLoadingStudent] = useState(false);
  const [adminLoadingAssignment, setAdminLoadingAssignment] = useState(false);
  const [thesisStatus, setThesisStatus] = useState<{ stage: string; score?: number } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.replace('/');
      return;
    }
    const storedRole = (localStorage.getItem('role') as Role | null) || 'STUDENT';
    const storedId = localStorage.getItem('userId') || '';
    setSessionRole(storedRole);
    setRoleView(storedRole === 'ADMIN' ? 'ADMIN' : storedRole);
    setSessionUserId(storedId);
    api
      .get('/admin/stats')
      .then((data) => setStats((data as any)?.stages ?? null))
      .catch(() => setStats(null));
  }, [router]);

  useEffect(() => {
    if (sessionRole !== 'ADMIN') {
      setRoleView(sessionRole);
    }
  }, [sessionRole]);

  useEffect(() => {
    if (sessionRole === 'STUDENT' && sessionUserId) {
      api
        .get<{ stage: string; score?: number }>(`/theses/student/${encodeURIComponent(sessionUserId)}/status`)
        .then((s) => setThesisStatus(s))
        .catch(() => setThesisStatus(null));
    }
  }, [sessionRole, sessionUserId]);

  
  

  const isAdmin = sessionRole === 'ADMIN';
  const isSupervisor = sessionRole === 'SUPERVISOR';
  const loadPending = useCallback(async () => {
    if (!isSupervisor || !sessionUserId) return;
    try {
      const response = await api.get<{ items: ApplicationItem[] }>(
        `/applications/pending?supervisorId=${encodeURIComponent(sessionUserId)}`,
      );
      setPending(response.items || []);
    } catch {
      setPending([]);
    }
  }, [isSupervisor, sessionUserId]);

  const loadAccepted = useCallback(
    async (query = '') => {
      if (!isSupervisor || !sessionUserId) return;
      setAcceptedLoading(true);
      try {
        const response = await api.get<{ items: AcceptedItem[] }>(
          `/theses/supervisor/${encodeURIComponent(sessionUserId)}/students?q=${encodeURIComponent(query)}`,
        );
        setAccepted(response.items || []);
      } catch {
        setAccepted([]);
      } finally {
        setAcceptedLoading(false);
      }
    },
    [isSupervisor, sessionUserId],
  );

  useEffect(() => {
    if (isSupervisor && sessionUserId) {
      loadPending();
      loadAccepted();
    }
  }, [isSupervisor, sessionUserId, loadAccepted, loadPending]);

  const loadAdminSupervisors = useCallback(
    async (query = '') => {
      setAdminLoadingSupervisor(true);
      try {
        const data = await api.get<AdminSupervisorItem[]>(`/admin/users/supervisors?q=${encodeURIComponent(query)}`);
        setAdminSupervisors(data || []);
      } catch {
        setAdminSupervisors([]);
      } finally {
        setAdminLoadingSupervisor(false);
      }
    },
    [],
  );

  const loadAdminStudents = useCallback(
    async (query = '') => {
      setAdminLoadingStudent(true);
      try {
        const data = await api.get<AdminStudentItem[]>(`/admin/users/students?q=${encodeURIComponent(query)}`);
        setAdminStudents(data || []);
      } catch {
        setAdminStudents([]);
      } finally {
        setAdminLoadingStudent(false);
      }
    },
    [],
  );

  const loadAdminAssignments = useCallback(
    async (query = '') => {
      setAdminLoadingAssignment(true);
      try {
        const data = await api.get<AdminAssignmentItem[]>(`/admin/students/assignments?q=${encodeURIComponent(query)}`);
        setAdminAssignments(data || []);
      } catch {
        setAdminAssignments([]);
      } finally {
        setAdminLoadingAssignment(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (isAdmin) {
      loadAdminSupervisors();
      loadAdminStudents();
      loadAdminAssignments();
    }
  }, [isAdmin, loadAdminAssignments, loadAdminStudents, loadAdminSupervisors]);

  const promptReason = (title: string, placeholder: string) =>
    new Promise<string>((resolve) => {
      let reason = '';
      const modal = Modal.confirm({
        title,
        content: (
          <Input.TextArea
            placeholder={placeholder}
            onChange={(event) => {
              reason = event.target.value;
            }}
          />
        ),
        onOk: () => {
          resolve(reason);
          modal.destroy();
        },
        onCancel: () => {
          resolve(reason);
          modal.destroy();
        },
      });
    });

  const decideApplication = async (id: string, approve: boolean) => {
    if (!approve) {
      const reason = await promptReason('Rechazar solicitud', 'Motivo');
      await api.patch(`/applications/${encodeURIComponent(id)}`, { approve: false, reason });
    } else {
      await api.patch(`/applications/${encodeURIComponent(id)}`, { approve: true });
    }
    await loadPending();
    await loadAccepted(acceptedSearch);
    messageApi.success('Actualizado');
  };

  const removeStudent = async (applicationId: string) => {
    const reason = await promptReason('Eliminar estudiante', 'Explique el motivo');
    await api.patch(`/applications/${encodeURIComponent(applicationId)}/remove`, {
      supervisorId: sessionUserId,
      reason,
    });
    messageApi.success('Estudiante removido');
    loadAccepted(acceptedSearch);
  };

  const chartOption = useMemo(
    () => ({
      tooltip: {},
      xAxis: { type: 'category', data: STAGES },
      yAxis: { type: 'value' },
      series: [
        {
          type: 'bar',
          data: stats ? STAGES.map((k) => stats[k] || 0) : [1, 2, 1, 0, 0],
        },
      ],
    }),
    [stats],
  );

  
  

  const deleteUserFromAdmin = useCallback(
    async (userId: string, scope: 'SUPERVISOR' | 'STUDENT') => {
      try {
        await api.delete(`/admin/users/${encodeURIComponent(userId)}`);
        messageApi.success('Usuario eliminado');
        if (scope === 'SUPERVISOR') {
          loadAdminSupervisors(adminSearchSupervisor);
        } else {
          loadAdminStudents(adminSearchStudent);
        }
        loadAdminAssignments(adminSearchAssignment);
      } catch (error: any) {
        messageApi.error(error?.message || 'No se pudo eliminar');
      }
    },
    [
      adminSearchAssignment,
      adminSearchStudent,
      adminSearchSupervisor,
      loadAdminAssignments,
      loadAdminStudents,
      loadAdminSupervisors,
      messageApi,
    ],
  );

  const confirmAdminRemoval = (userId: string, scope: 'SUPERVISOR' | 'STUDENT') => {
    Modal.confirm({
      title: 'Eliminar usuario',
      content: 'Esta accion eliminara al usuario y sus datos asociados.',
      okText: 'Eliminar',
      okType: 'danger',
      onOk: () => deleteUserFromAdmin(userId, scope),
    });
  };

  return (
    <Row gutter={[16, 16]}>
      {contextHolder}
      {/* Admin no longer puede alternar a otras vistas */}

      {isAdmin && (
        <>
          <Col span={8}>
            <Card>
              <Statistic title="Tasa de aprobacion (ejemplo)" value={75} suffix="%" />
            </Card>
          </Col>
          <Col span={16}>
            <Card title="Progreso por etapa (todos los estudiantes)">
              <ReactECharts option={chartOption} style={{ height: 320 }} />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Profesores registrados">
              <Input.Search
                placeholder="Buscar profesor"
                allowClear
                value={adminSearchSupervisor}
                onChange={(event) => setAdminSearchSupervisor(event.target.value)}
                onSearch={(value) => loadAdminSupervisors(value)}
                style={{ maxWidth: 320, marginBottom: 12 }}
              />
              <List
                loading={adminLoadingSupervisor}
                dataSource={adminSupervisors}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button key="delete" danger type="link" onClick={() => confirmAdminRemoval(item.id, 'SUPERVISOR')}>
                        Eliminar
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={`${item.name || '(Sin nombre)'} - ${item.email}`}
                      description={`Areas: ${item.researchAreas?.join(', ') || 'n/d'}`}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Estudiantes registrados">
              <Input.Search
                placeholder="Buscar estudiante"
                allowClear
                value={adminSearchStudent}
                onChange={(event) => setAdminSearchStudent(event.target.value)}
                onSearch={(value) => loadAdminStudents(value)}
                style={{ maxWidth: 320, marginBottom: 12 }}
              />
              <List
                loading={adminLoadingStudent}
                dataSource={adminStudents}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button key="delete" danger type="link" onClick={() => confirmAdminRemoval(item.id, 'STUDENT')}>
                        Eliminar
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={`${item.name || '(Sin nombre)'} - ${item.email}`}
                      description={`Carrera: ${item.major || 'n/d'} · Creditos: ${item.credits ?? 0}`}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Asignaciones aprobadas">
              <Input.Search
                placeholder="Buscar por estudiante o profesor"
                allowClear
                value={adminSearchAssignment}
                onChange={(event) => setAdminSearchAssignment(event.target.value)}
                onSearch={(value) => loadAdminAssignments(value)}
                style={{ maxWidth: 320, marginBottom: 12 }}
              />
              <List
                loading={adminLoadingAssignment}
                dataSource={adminAssignments}
                renderItem={(item) => (
                  <List.Item>
                    <List.Item.Meta
                      title={`${item.student.name || item.student.email} → ${item.supervisor.name || item.supervisor.email}`}
                      description={`Aprobado el ${
                        item.approvedAt ? new Date(item.approvedAt).toLocaleDateString() : 'n/d'
                      }`}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
        </>
      )}

      {roleView === 'STUDENT' && (
        <>
          <Col span={12}>
            <Card title="Mi progreso de tesis">
              <Typography.Paragraph>
                Etapa actual:{' '}
                {(() => {
                  const stage = thesisStatus?.stage;
                  if (!stage || stage === 'NOT_STARTED') return 'Aun no has iniciado';
                  const map: Record<string, string> = {
                    PROPOSAL: 'PROPOSAL (Propuesta)',
                    MIDTERM: 'MIDTERM (Entrega intermedia)',
                    REVIEW: 'REVIEW (Revision del director)',
                    DEFENSE: 'DEFENSE (Defensa)',
                    ARCHIVED: 'ARCHIVED (Finalizado)',
                  };
                  return map[stage] || stage;
                })()}
              </Typography.Paragraph>
              {thesisStatus?.stage === 'ARCHIVED' && (
                <Typography.Text type="success">Calificacion: {thesisStatus.score ?? 'n/d'}</Typography.Text>
              )}
            </Card>
          </Col>
          <Col span={12}>
            <Card title="Subida rapida">
              <Input
                placeholder="ID de Tesis"
                value={thesisId}
                onChange={(event) => setThesisId(event.target.value)}
                style={{ marginBottom: 8 }}
              />
              <Upload
                beforeUpload={(file) => {
                  if (file.size > 50 * 1024 * 1024) {
                    messageApi.error('El archivo supera 50MB');
                    return Upload.LIST_IGNORE;
                  }
                  return true;
                }}
                customRequest={async (options: any) => {
                  const { file, onSuccess, onError } = options;
                  try {
                    if (!thesisId) throw new Error('ID de Tesis requerido');
                    const { url } = await api.post<{ url: string }>(
                      `/theses/${thesisId}/submissions/upload-url`,
                      { fileKey: file.name },
                    );
                    await fetch(url, { method: 'PUT', body: file });
                    messageApi.success('Archivo subido');
                    await api.post(`/theses/student/${encodeURIComponent(sessionUserId || '')}/upload`, { fileKey: file.name }).catch(() => {});
                    onSuccess({}, file);
                  } catch (error: any) {
                    messageApi.error(error?.message || 'Fallo al subir');
                    onError(error);
                  }
                }}
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />}>Subir archivo (&lt;=50MB)</Button>
              </Upload>
            </Card>
          </Col>
        </>
      )}

      {roleView === 'SUPERVISOR' && (
        <>
          <Col span={12}>
            <Card title="Solicitudes pendientes de aprobacion">
              <List
                dataSource={pending}
                renderItem={(application) => (
                  <List.Item
                    actions={[
                      <Button key="approve" type="link" onClick={() => decideApplication(application.id, true)}>
                        Aceptar
                      </Button>,
                      <Button key="reject" type="link" danger onClick={() => decideApplication(application.id, false)}>
                        Rechazar
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar>
                          {(application.studentName || application.studentId || 'S').charAt(0).toUpperCase()}
                        </Avatar>
                      }
                      title={`${application.studentName || '(Sin nombre)'} - ${application.studentId}`}
                      description={application.researchArea || 'Sin linea registrada'}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
          <Col span={12}>
            <Card title="Herramientas del director">
              <Input
                placeholder="ID de Tesis (para descarga)"
                value={thesisId}
                onChange={(event) => setThesisId(event.target.value)}
                style={{ margin: '8px 0' }}
              />
              <Button
                icon={<DownloadOutlined />}
                onClick={async () => {
                  try {
                    if (!thesisId) {
                      messageApi.error('ID de Tesis requerido');
                      return;
                    }
                    const fileKey = window.prompt('Nombre del archivo a descargar (fileKey)');
                    if (!fileKey) return;
                    const { url } = await api.get<{ url: string }>(
                      `/theses/${thesisId}/submissions/${encodeURIComponent(fileKey)}/download-url`,
                    );
                    window.open(url, '_blank');
                  } catch (error: any) {
                    messageApi.error(error?.message || 'Fallo al descargar');
                  }
                }}
              >
                Descargar
              </Button>
              <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
                Para chatear con tus estudiantes utiliza el boton &quot;Abrir chat&quot; en la esquina inferior derecha.
              </Typography.Paragraph>
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Estudiantes aceptados">
              <Input.Search
                placeholder="Buscar estudiantes"
                allowClear
                value={acceptedSearch}
                onChange={(event) => setAcceptedSearch(event.target.value)}
                onSearch={(value) => loadAccepted(value)}
                style={{ maxWidth: 320, marginBottom: 12 }}
              />
              <List
                loading={acceptedLoading}
                dataSource={accepted}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button
                        key="download"
                        type="link"
                        disabled={!item.lastSubmissionKey}
                        onClick={async () => {
                          if (!item.lastSubmissionKey || !item.thesisId) return;
                          try {
                            await api.post(
                              `/theses/supervisor/${encodeURIComponent(sessionUserId)}/student/${encodeURIComponent(
                                item.studentId,
                              )}/download`,
                              {},
                            );
                            const key = item.lastSubmissionKey;
                            const { url } = await api.get<{ url: string }>(
                              `/theses/${item.thesisId}/submissions/${encodeURIComponent(key)}/download-url`,
                            );
                            window.open(url, '_blank');
                            loadAccepted(acceptedSearch);
                          } catch (error: any) {
                            messageApi.error(error?.message || 'No se pudo descargar');
                          }
                        }}
                      >
                        Descargar
                      </Button>,
                      <Button
                        key="pass"
                        type="link"
                        onClick={async () => {
                          try {
                            await api.post(
                              `/theses/supervisor/${encodeURIComponent(sessionUserId)}/student/${encodeURIComponent(
                                item.studentId,
                              )}/pass`,
                            );
                            messageApi.success('Marcado para defensa');
                            loadAccepted(acceptedSearch);
                          } catch (error: any) {
                            messageApi.error(error?.message || 'No se pudo marcar');
                          }
                        }}
                        disabled={item.stage === 'ARCHIVED' || item.stage === 'DEFENSE'}
                      >
                        Pass
                      </Button>,
                      <Button
                        key="chat"
                        type="link"
                        icon={<MessageOutlined />}
                        onClick={() => messageApi.info('Abra el chat para conversar con este estudiante')}
                      >
                        Chat
                      </Button>,
                      <Button key="remove" type="link" danger onClick={() => removeStudent(item.applicationId)}>
                        Eliminar
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar src={item.studentPhotoUrl}>
                          {(item.studentName || item.studentId || 'S').charAt(0).toUpperCase()}
                        </Avatar>
                      }
                      title={`${item.studentName || '(Sin nombre)'} - ${item.studentId}`}
                      description={`Etapa: ${item.stage || 'n/d'} · Aceptado el ${
                        item.approvedAt ? new Date(item.approvedAt).toLocaleDateString() : 'n/d'
                      } - Linea: ${item.researchArea || 'n/d'}`}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
          <Col span={24}>
            <Card title="Lista de calificacion">
              <List
                dataSource={accepted.filter((a) => a.stage === 'DEFENSE')}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button
                        key="grade"
                        type="primary"
                        onClick={async () => {
                          const scoreStr = window.prompt('Ingrese calificacion (0-10)');
                          if (scoreStr === null) return;
                          const score = Number(scoreStr);
                          if (Number.isNaN(score) || score < 0 || score > 10) {
                            messageApi.error('Calificacion invalida');
                            return;
                          }
                          try {
                            await api.post(
                              `/theses/supervisor/${encodeURIComponent(sessionUserId)}/student/${encodeURIComponent(
                                item.studentId,
                              )}/grade`,
                              { score },
                            );
                            messageApi.success('Calificacion guardada');
                            loadAccepted(acceptedSearch);
                          } catch (error: any) {
                            messageApi.error(error?.message || 'No se pudo calificar');
                          }
                        }}
                      >
                        Calificar
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={`${item.studentName || item.studentId}`}
                      description={`Etapa: ${item.stage}`}
                    />
                  </List.Item>
                )}
              />
            </Card>
          </Col>
        </>
      )}
    </Row>
  );
}

