export type Role = 'STUDENT' | 'SUPERVISOR' | 'ADMIN';

export interface ProfileBase { id: string; role: Role; name?: string; photoUrl?: string }
export interface StudentProfile extends ProfileBase { role: 'STUDENT'; major?: string; credits?: number }
export interface SupervisorProfile extends ProfileBase { role: 'SUPERVISOR'; courses?: string[]; researchAreas?: string[] }
export interface AdminProfile extends ProfileBase { role: 'ADMIN'; department?: string }
export type AnyProfile = StudentProfile | SupervisorProfile | AdminProfile;

export interface ApplicationRecord {
  id: string;
  studentId: string;
  supervisorId: string;
  researchArea: string;
  intro?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason?: string;
  createdAt: string;
}

class InMemoryStore {
  profiles = new Map<string, AnyProfile>();
  applications: ApplicationRecord[] = [];

  upsertProfile(p: AnyProfile) {
    this.profiles.set(p.id, p);
    return p;
  }
  getProfile(id: string) {
    return this.profiles.get(id) || null;
  }
  listSupervisorsByArea(area: string) {
    return Array.from(this.profiles.values()).filter(
      (p) => p.role === 'SUPERVISOR' && (p.researchAreas || []).includes(area),
    ) as SupervisorProfile[];
  }
  listResearchAreas() {
    const set = new Set<string>();
    for (const p of this.profiles.values()) {
      if (p.role === 'SUPERVISOR' && p.researchAreas) p.researchAreas.forEach((a) => set.add(a));
    }
    return Array.from(set.values());
  }
  createApplication(a: Omit<ApplicationRecord, 'id' | 'status' | 'createdAt'> & { status?: ApplicationRecord['status'] }) {
    const rec: ApplicationRecord = {
      id: 'app_' + Math.random().toString(36).slice(2),
      status: a.status || 'PENDING',
      createdAt: new Date().toISOString(),
      ...a,
    };
    this.applications.push(rec);
    return rec;
  }
  getLatestByStudent(studentId: string) {
    const list = this.applications.filter((x) => x.studentId === studentId);
    return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] || null;
  }
  listPendingForSupervisor(supervisorId: string) {
    return this.applications.filter((x) => x.supervisorId === supervisorId && x.status === 'PENDING');
  }
  updateApplication(id: string, patch: Partial<ApplicationRecord>) {
    const rec = this.applications.find((x) => x.id === id);
    if (rec) Object.assign(rec, patch);
    return rec || null;
  }
  resetByStudent(studentId: string) {
    const latest = this.getLatestByStudent(studentId);
    if (latest && latest.status === 'REJECTED') {
      this.applications = this.applications.filter((x) => x.id !== latest.id);
      return true;
    }
    return false;
  }
}

export const store = new InMemoryStore();

