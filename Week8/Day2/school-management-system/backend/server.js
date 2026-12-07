
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';

// Import des routes
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import studentRoutes from './routes/students.js';
import teacherRoutes from './routes/teachers.js';
import courseRoutes from './routes/courses.js';
import gradeRoutes from './routes/grades.js';
import reviewRoutes from './routes/reviews.js';
import notificationRoutes from './routes/notifications.js';
import teacherWorkspaceRoutes from './routes/teacherWorkspace.js';

const app = express();

// Configuration de sécurité
app.use(helmet());

// Configuration CORS
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ],
  credentials: true
}));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes REST
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);

// Espace de travail enseignant
app.use('/api/teacher-workspace', teacherWorkspaceRoutes);

// Route d'accueil
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'School Management API is running'
  });
});

// Vérification du backend
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend is healthy'
  });
});

// Gestion des routes inexistantes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route API introuvable : ${req.method} ${req.originalUrl}`
  });
});

// Gestion globale des erreurs
app.use((error, req, res, next) => {
  console.error('Server error:', error);

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Internal Server Error'
  });
});

// Port du serveur
const PORT = process.env.PORT || 5000;

// Démarrage du serveur
async function startServer() {
  try {
    const mongoUri =
      process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error('MongoDB URI missing in .env');
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET missing in .env');
    }

    await mongoose.connect(mongoUri);

    console.log('MongoDB connected successfully');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log('REST API ready');
    });

  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
