export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  database: {
    url: process.env.DATABASE_URL || 'postgresql://paybridge:paybridge@localhost:5432/paybridge',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  blockchain: {
    rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
    privateKey: process.env.PRIVATE_KEY,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret',
  },
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
  },
});
