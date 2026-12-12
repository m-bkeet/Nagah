import { Router } from 'express';
import { apiRouter } from './routes';

export const versionRouter = Router();

// v1 Router with prefix normalization
versionRouter.use(['/v1', '/v1/'], (req, res, next) => {
  req.url = req.url.replace(/^\/v1\/?/, '') || '/';
  return apiRouter(req, res, next);
});

// Default unversioned fallback
versionRouter.use('/', apiRouter);
