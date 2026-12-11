import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health-routes.js';


const app = express();

// Middlewares
app.use(cors({
    origin: 'http://localhost:4200'
}));
app.use(express.json());


// Routes
app.use('/api', healthRoutes);

export default app;
