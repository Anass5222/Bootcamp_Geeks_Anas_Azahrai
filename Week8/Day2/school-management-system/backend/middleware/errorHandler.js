export const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route introuvable : ${req.originalUrl}`
  });
};

export const errorHandler = (err, req, res, next) => {
  console.error("Erreur :", err.message);

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Erreur interne du serveur"
  });
};
