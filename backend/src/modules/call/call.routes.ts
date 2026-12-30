import { Router } from 'express';
import { env } from '../../config/env.js';

interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

/** ICE configuration is served by the API so TURN credentials can rotate without a web redeploy. */
export function createCallRouter() {
  const router = Router();

  router.get('/ice-servers', (_req, res) => {
    const iceServers: IceServer[] = [{ urls: env.STUN_URLS }];
    if (env.TURN_URL) {
      iceServers.push({ urls: env.TURN_URL, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL });
    }
    res.set('Cache-Control', 'private, max-age=300').json({ iceServers });
  });

  return router;
}
