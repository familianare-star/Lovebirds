import { buildApp } from './app';
import { env } from './config/env';
import { logger } from './utils/logger';

const app = buildApp();

app.listen(env.PORT, () => {
  logger.info(`Lovebirds API listening on port ${env.PORT}`);
});
