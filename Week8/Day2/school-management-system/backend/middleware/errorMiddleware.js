export function notFound(req, res) {
  res.status(404).json({
    message: `Route introuvable : ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(error, req, res, next) {
  console.error(error);

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'valeur';

    return res.status(409).json({
      message: `Cette ${field} existe déjà.`
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(error.errors)
        .map((e) => e.message)
        .join(' ')
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      message: 'Identifiant ou valeur invalide.'
    });
  }

  if (error.name === 'MulterError') {
    return res.status(400).json({
      message: error.message
    });
  }

  res.status(error.status || 500).json({
    message: error.message || 'Erreur interne du serveur.'
  });
}