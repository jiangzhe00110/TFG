import { TopicsService } from '../src/modules/topics/topics.service';

describe('TopicsService', () => {
  const svc = new TopicsService();

  it('create should default status to OPEN', () => {
    const t = svc.create({ title: 'T1', description: 'Desc', tags: ['a'] });
    expect(t).toHaveProperty('status', 'OPEN');
    expect(t).toHaveProperty('id');
  });

  it('list should return empty placeholder structure', () => {
    const r = svc.list(undefined, { page: 1, pageSize: 10 });
    expect(r).toMatchObject({ items: [], page: 1, pageSize: 10, total: 0 });
  });
});

