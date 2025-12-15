import { ThesesService } from '../src/modules/theses/theses.service';

describe('Workflow (ThesesService)', () => {
  const svc = new ThesesService();

  it('create should return an id and echo fields', () => {
    const data = { studentId: 's1', supervisorId: 'p1', topicId: 't1' } as any;
    const r = svc.create(data);
    expect(r).toHaveProperty('id');
    expect(r).toMatchObject(data);
  });
});

