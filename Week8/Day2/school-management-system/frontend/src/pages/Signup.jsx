
const handleSignup = async (event) => {
  event.preventDefault();

  setError("");
  setSuccess("");

  const cleanName = fullName.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanRole = accountType.toLowerCase();

  if (!cleanName || !cleanEmail || !password) {
    setError("Veuillez remplir tous les champs.");
    return;
  }

  if (cleanName.split(/\s+/).length < 2) {
    setError("Veuillez saisir votre prénom et votre nom.");
    return;
  }

  if (!["student", "teacher"].includes(cleanRole)) {
    setError("Choisissez Student ou Teacher.");
    return;
  }

  if (password.length < 8) {
    setError("Le mot de passe doit contenir au moins 8 caractères.");
    return;
  }

  try {
    setLoading(true);

    const response = await api.post("/auth/register", {
      name: cleanName,
      role: cleanRole,
      email: cleanEmail,
      password
    });

    // Compatible Axios et Fetch
    const raw = response?.data ?? response;

    const payload = raw?.data ?? raw;

    console.log("REGISTER RESPONSE:", response);
    console.log("REGISTER PAYLOAD:", payload);

    // Vérifier la confirmation du backend
    if (payload?.success !== true) {
      throw new Error(
        payload?.message || "L'inscription a échoué."
      );
    }

    // En deuxième option, aucun token n'est nécessaire.
    // Le backend doit retourner le profil utilisateur.
    const user = payload.user;

    if (!user || !user.email || !user.role) {
      console.error("Profil utilisateur absent :", payload);

      throw new Error(
        "Le compte a été créé, mais le profil utilisateur est absent de la réponse."
      );
    }

    // Ne pas enregistrer de JWT ici.
    setSuccess(
      "Compte créé avec succès ! Connectez-vous maintenant avec votre adresse email et votre mot de passe."
    );

    setFullName("");
    setEmail("");
    setPassword("");

    console.log("Compte créé :", user);

  } catch (error) {
    console.error("SIGNUP ERROR:", error);
    console.error("BACKEND RESPONSE:", error.response?.data);

    setError(
      error.response?.data?.message ||
      error.message ||
      "Erreur lors de l'inscription."
    );

  } finally {
    setLoading(false);
  }
};
