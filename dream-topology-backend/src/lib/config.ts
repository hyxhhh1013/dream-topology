import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const isProduction = process.env.NODE_ENV === 'production';

const DEV_JWT_FALLBACK = 'dev_jwt_secret_change_in_production';
const DEV_ENC_FALLBACK = 'dev_32_byte_encryption_key_here!';

const resolvedJwtSecret = process.env.JWT_SECRET || (isProduction ? '' : DEV_JWT_FALLBACK);
const resolvedEncKey = process.env.ENCRYPTION_KEY || (isProduction ? '' : DEV_ENC_FALLBACK);

if (isProduction) {
  if (!resolvedJwtSecret || resolvedJwtSecret.length < 32 || resolvedJwtSecret === DEV_JWT_FALLBACK) {
    throw new Error('FATAL: Production JWT_SECRET must be set and at least 32 characters long.');
  }
  if (!resolvedEncKey || resolvedEncKey.length < 32 || resolvedEncKey === DEV_ENC_FALLBACK) {
    throw new Error('FATAL: Production ENCRYPTION_KEY must be set and at least 32 characters long.');
  }
}

export const config = {
  // Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  HOST: process.env.HOST || (isProduction ? '127.0.0.1' : '0.0.0.0'),
  PORT: Number(process.env.PORT) || 3000,

  // Database
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',

  // OpenAI / DeepSeek
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1',

  // Zhipu AI
  ZHIPU_API_KEY: process.env.ZHIPU_API_KEY || '',
  ZHIPU_BASE_URL: process.env.ZHIPU_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4',

  // Security
  JWT_SECRET: resolvedJwtSecret,
  ENCRYPTION_KEY: resolvedEncKey,

  // CORS
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || (isProduction ? 'https://dream.hyxhhh.site' : 'http://localhost:5173'),
  CORS_ORIGINS: process.env.CORS_ORIGINS || '',

  // Health device client IDs
  XIAOMI_CLIENT_ID: process.env.XIAOMI_CLIENT_ID || '',
  HUAWEI_CLIENT_ID: process.env.HUAWEI_CLIENT_ID || '',

  get corsOrigins(): string[] {
    if (this.CORS_ORIGINS) {
      return this.CORS_ORIGINS.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    const origin = this.FRONTEND_ORIGIN;
    if (origin) {
      return origin.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    return isProduction ? ['https://dream.hyxhhh.site'] : ['http://localhost:5173'];
  },

  // AI model names (auto-align default chat model when OPENAI_BASE_URL points to Zhipu BigModel)
  AI_CHAT_MODEL:
    process.env.AI_CHAT_MODEL ||
    ((process.env.OPENAI_BASE_URL || '').includes('bigmodel.cn') ? 'glm-4-flash' : 'deepseek-chat'),
  AI_EMBEDDING_MODEL: process.env.AI_EMBEDDING_MODEL || 'embedding-3',
  AI_IMAGE_MODEL: process.env.AI_IMAGE_MODEL || 'cogview-3',
};

export default config;
