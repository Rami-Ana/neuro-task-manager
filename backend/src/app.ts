import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health-routes.js';
import authRoutes from './routes/auth-routes.js';

const app = express();

/* Middlewares*/
const corsOrigin = process.env.CORS_ORIGIN;

if (!corsOrigin) {
  throw new Error('Missing CORS_ORIGIN environment variable');
}

app.use(cors({ origin: corsOrigin })); 
app.use(express.json()); //registrar el middleware.


/* Routes*/
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);

export default app;
