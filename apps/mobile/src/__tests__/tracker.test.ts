// jest.mock çağrıları içe aktarmalardan önce çalışacak şekilde yukarı taşınır.
import { __queued, __resetTracker, flush, track } from '@/lib/tracker';

jest.mock('@/lib/env', () => ({
  env: { supabaseUrl: 'https://ornek.supabase.co', supabaseKey: 'sb_publishable_test' },
  isBackendConfigured: true,
}));
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
  };
});

describe('Ölçüm istemcisi', () => {
  const fetchMock = jest.fn(async () => ({ ok: true, json: async () => ({ accepted: 1 }) }));
  beforeEach(() => {
    __resetTracker();
    fetchMock.mockClear();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  it('aynı gösterimi oturumda bir kez kuyruğa alır, tıklamaları her seferinde', () => {
    const imp = { kind: 'impression', subject_type: 'advertisement', subject_id: 'a1' } as const;
    track(imp);
    track(imp);
    track({ ...imp, kind: 'click' });
    track({ ...imp, kind: 'click' });
    track({ kind: 'view', place_id: 'p1' });
    track({ kind: 'view', place_id: 'p1' });
    expect(__queued()).toHaveLength(4);
  });

  it('toplu gönderir; yalnızca cihaz kimliği ve olaylar yollanır, publishable anahtar kullanılır', async () => {
    track({ kind: 'phone', place_id: 'p1' });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://ornek.supabase.co/functions/v1/track');
    expect((init.headers as Record<string, string>).apikey).toBe('sb_publishable_test');
    const body = JSON.parse(init.body as string);
    expect(Object.keys(body).sort()).toEqual(['device_id', 'events']);
    expect(body.device_id).toMatch(/^[a-f0-9-]{36}$/);
    expect(body.events).toEqual([{ kind: 'phone', place_id: 'p1' }]);
    expect(__queued()).toHaveLength(0);
  });

  it('ağ hatasında uygulamayı bozmaz', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline') as never);
    track({ kind: 'website', place_id: 'p2' });
    await expect(flush()).resolves.toBeUndefined();
  });
});
