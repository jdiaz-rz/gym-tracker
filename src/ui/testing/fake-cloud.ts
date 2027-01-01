// El servidor de la nube, de mentira y en la memoria: responde lo mismo que Supabase con `fortka-servidor/sql`.
type Row = { id: number; created_at: string; content: string; photos: string[] };

export function fakeCloud() {
  const s = {
    online: true,
    /** Si está, todo responde con este número. */
    down: null as number | null,
    user: 'ana',
    device: null as string | null,
    copies: [] as Row[],
    /** Por su nombre, cerradas. */
    photos: {} as Record<string, string>,
    refresh: 'r0',
    access: 'a0',
    deleted: false,
    policy: null as number | null,
    /** Lo que se pidió, en orden. */
    asked: [] as string[],
  };
  let n = 0;
  const reply = (status: number, body: unknown) => ({
    status,
    ok: status < 400,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  });
  const clean = () => {
    const used = s.copies.flatMap((c) => c.photos);
    s.photos = Object.fromEntries(Object.entries(s.photos).filter(([name]) => used.includes(name)));
  };
  const give = () => {
    n++;
    s.refresh = `r${n}`;
    s.access = `a${n}`;
    return reply(200, {
      access_token: s.access,
      refresh_token: s.refresh,
      expires_in: 3600,
      user: { id: s.user, email: `${s.user}@prueba.invalid` },
    });
  };

  async function answer(url: string, init: { headers: Record<string, string>; body?: string }) {
    const path = url.replace(/^https?:\/\/[^/]+/, '');
    s.asked.push(path.replace(/^\/(auth|rest)\/v1\//, '').replace(/[?&]select=.*/, ''));
    if (!s.online) throw new TypeError('Network request failed');
    if (s.down) return reply(s.down, { message: 'caído' });
    const send = init.body ? JSON.parse(init.body) : {};
    if (path.includes('grant_type=id_token'))
      return send.id_token === 'bueno' ? give() : reply(400, { error: 'invalid request' });
    if (path.includes('grant_type=refresh_token'))
      return send.refresh_token === s.refresh ? give() : reply(400, { error_code: 'refresh_token_not_found' });
    if (init.headers.Authorization !== `Bearer ${s.access}`) return reply(401, { code: 'PGRST303' });
    if (path.includes('/logout')) return reply(204, undefined);
    if (path.includes('cloud_account')) return reply(200, s.device ? [{ device: s.device }] : []);
    if (path.includes('delete_account')) {
      s.device = null;
      s.copies = [];
      s.photos = {};
      s.refresh = '';
      s.deleted = true;
      return reply(204, undefined);
    }
    if (path.includes('accept_policy')) {
      s.policy = send.p_version;
      return reply(204, undefined);
    }
    if (path.includes('keep_last_copy')) {
      s.copies = s.copies.slice(0, 1);
      clean();
      return reply(204, undefined);
    }
    if (path.includes('use_device')) {
      s.device = send.p_device;
      return reply(204, undefined);
    }
    if (path.includes('cloud_photo')) {
      const name = /name=eq\.(\w+)/.exec(path)?.[1];
      if (!name)
        return reply(
          200,
          Object.keys(s.photos).map((n) => ({ name: n })),
        );
      return reply(200, name in s.photos ? [{ content: s.photos[name] }] : []);
    }
    if (/save_(copy|photo)/.test(path) && s.device !== send.p_device)
      return reply(400, { code: 'P0001', message: s.device ? 'OTHER_DEVICE' : 'NO_DEVICE' });
    if (path.includes('save_photo')) {
      s.photos[send.p_name] ??= send.p_content;
      return reply(204, undefined);
    }
    if (path.includes('save_copy')) {
      const at = `2026-12-31T10:00:0${n}.000Z`;
      const row = { id: (s.copies[0]?.id ?? 0) + 1, created_at: at, content: send.p_content, photos: send.p_photos };
      s.copies = [row, ...s.copies].slice(0, 3);
      clean();
      return reply(200, at);
    }
    const id = /id=eq\.(\d+)/.exec(path)?.[1];
    return id
      ? reply(
          200,
          s.copies.filter((c) => c.id === Number(id)).map(({ content }) => ({ content })),
        )
      : reply(
          200,
          s.copies.map(({ id, created_at }) => ({ id, created_at })),
        );
  }
  return { s, answer };
}
