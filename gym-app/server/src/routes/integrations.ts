import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse, uuidParam } from '../lib/http.js';
import { poprawnaStrefa } from '../lib/integracje/index.js';
import { tcxTreningu } from '../lib/integracje/plik.js';
import { HttpError } from '../lib/http.js';
import { loadWorkout } from './workouts.js';

const providerParam = z.object({ provider: z.enum(['strava', 'whoop', 'dropbox']) });

export async function integrationRoutes(app: FastifyInstance) {
  const integ = app.integracje;

  app.get('/integrations', async (req) => integ.lista(req.userId));

  app.post('/integrations/:provider/start', async (req) => {
    const { provider } = parse(providerParam, req.params);
    const b = parse(z.object({ timeZone: z.string().max(64).optional() }).default({}), req.body ?? {});
    const timeZone = poprawnaStrefa(b.timeZone);
    return { url: await integ.start(req.userId, provider, timeZone ? { timeZone } : {}) };
  });

  app.patch('/integrations/:provider', async (req) => {
    const { provider } = parse(providerParam, req.params);
    const b = parse(z.object({ autoUpload: z.boolean().optional(), timeZone: z.string().max(64).optional() }), req.body);
    const timeZone = poprawnaStrefa(b.timeZone);
    return { settings: await integ.ustawienia(req.userId, provider, { ...(b.autoUpload !== undefined ? { autoUpload: b.autoUpload } : {}), ...(timeZone ? { timeZone } : {}) }) };
  });

  app.delete('/integrations/:provider', async (req) => {
    const { provider } = parse(providerParam, req.params);
    await integ.rozlacz(req.userId, provider);
    return { ok: true };
  });

  /** Stan treningu w połączonych usługach: aktywność w Stravie i dane WHOOP z tego czasu. */
  app.get('/workouts/:id/integrations', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const lista = await integ.lista(req.userId);
    const polaczone = (p: 'strava' | 'whoop' | 'dropbox') => lista.find((x) => x.provider === p)?.connected === true;
    const e = await integ.eksport(id, 'strava');
    const d = await integ.eksport(id, 'dropbox');
    let whoop: Awaited<ReturnType<typeof integ.whoopDlaTreningu>> = null;
    let whoopPo: Awaited<ReturnType<typeof integ.whoopPoTreningu>> = null;
    let whoopError: string | null = null;
    if (polaczone('whoop')) {
      try {
        [whoop, whoopPo] = await Promise.all([integ.whoopDlaTreningu(req.userId, id), integ.whoopPoTreningu(req.userId, id).catch(() => null)]);
      } catch (err) {
        whoopError = (err as Error).message;
      }
    }
    return {
      strava: polaczone('strava') || e
        ? { connected: polaczone('strava'), status: e?.status ?? null, activityId: e?.externalId ?? null, url: e?.externalId ? `https://www.strava.com/activities/${e.externalId}` : null, error: e?.error ?? null }
        : null,
      whoop: polaczone('whoop') ? { workout: whoop, nextMorning: whoopPo, error: whoopError } : null,
      dropbox: polaczone('dropbox') || d ? { connected: polaczone('dropbox'), status: d?.status ?? null, path: d?.externalId ?? null, error: d?.error ?? null } : null,
    };
  });

  /** Plik TCX do ręcznego wgrania na Stravę (działa bez kluczy API i bez połączenia). */
  app.get('/workouts/:id/strava-file', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const w = await loadWorkout(app.db, req.userId, id);
    if (!w) throw new HttpError(404, 'Nie znaleziono treningu');
    return tcxTreningu(w);
  });

  app.post('/workouts/:id/strava', async (req) => {
    const { id } = parse(uuidParam, req.params);
    return integ.wyslijDoStravy(req.userId, id);
  });

  app.post('/workouts/:id/dropbox', async (req) => {
    const { id } = parse(uuidParam, req.params);
    return integ.wyslijDoDropboxa(req.userId, id);
  });

  app.get('/whoop/summary', async (req) => integ.whoopPodsumowanie(req.userId));
  app.get('/whoop/activities', async (req) =>
    (await integ.whoopAktywnosci(req.userId)).map((a) => ({ ...a, start: new Date(a.start).toISOString(), koniec: new Date(a.koniec).toISOString() })),
  );
  app.get('/whoop/insights', async (req) => integ.whoopAnaliza(req.userId));
}
