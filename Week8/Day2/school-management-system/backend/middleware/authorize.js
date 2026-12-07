
const normalizeRole = (role) => {
  const value = String(role || "").trim().toLowerCase();

  const aliases = {
    administrator: "admin",
    administrateur: "admin",
    enseignant: "teacher",
    etudiant: "student"
  };

  return aliases[value] || value;
};

export const authorize = (...allowedRoles) => {
  const roles = allowedRoles.map(normalizeRole);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentification nécessaire"
      });
    }

    const userRole = normalizeRole(req.user.role);

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Vous n'avez pas la permission d'effectuer cette action",
        requiredRoles: roles,
        userRole
      });
    }

    next();
  };
};
