
const API = (
  process.env.API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

let passed = 0;
let failed = 0;

function check(label, actual, expected) {
  if (actual === expected) {
    console.log(`✅ PASS | ${label} | HTTP ${actual}`);
    passed++;
  } else {
    console.log(
      `❌ FAIL | ${label} | Attendu ${expected}, obtenu ${actual}`
    );
    failed++;
  }
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json"
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body
      ? JSON.stringify(options.body)
      : undefined
  });

  const text = await response.text();

  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  return {
    status: response.status,
    ok: response.ok,
    data
  };
}

function getToken(result) {
  return (
    result.data?.token ||
    result.data?.data?.token ||
    null
  );
}

function getUser(result) {
  return (
    result.data?.user ||
    result.data?.data?.user ||
    null
  );
}

// ------------------------------------
// INSCRIPTION
// ------------------------------------

async function signup(role) {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

  const account = {
    firstName: role === "student" ? "Student" : "Teacher",
    lastName: `Test${suffix}`,
    name: `${role} Test ${suffix}`,
    email: `${role}.${suffix}@example.com`,
    password: "TestAccount123!",
    role
  };

  console.log(`\nINSCRIPTION ${role.toUpperCase()}`);

  const result = await request("/auth/register", {
    method: "POST",
    body: account
  });

  check(
    `Inscription ${role}`,
    result.status,
    201
  );

  if (!result.ok) {
    console.log("Réponse backend :", result.data);
    return null;
  }

  console.log("Email créé :", account.email);

  return account;
}

// ------------------------------------
// CONNEXION
// ------------------------------------

async function login(account, expectedRole) {
  console.log(`\nCONNEXION ${expectedRole.toUpperCase()}`);

  const result = await request("/auth/login", {
    method: "POST",
    body: {
      email: account.email,
      password: account.password
    }
  });

  check(
    `Connexion ${expectedRole}`,
    result.status,
    200
  );

  if (!result.ok) {
    console.log("Réponse backend :", result.data);
    return null;
  }

  const token = getToken(result);
  const user = getUser(result);

  if (!token) {
    console.log("Token absent :", result.data);
    failed++;
    return null;
  }

  check(
    `Rôle de ${expectedRole}`,
    user?.role,
    expectedRole
  );

  return token;
}

// ------------------------------------
// TEST AUTH / ME
// ------------------------------------

async function testMe(token, expectedRole) {
  const result = await request("/auth/me", {
    token
  });

  check(
    `Authentification /me ${expectedRole}`,
    result.status,
    200
  );

  const user = result.data?.user;

  check(
    `Identité /me ${expectedRole}`,
    user?.role,
    expectedRole
  );
}

// ------------------------------------
// TEST PERMISSIONS
// ------------------------------------

async function testStudentPermissions(token) {
  console.log("\nPERMISSIONS ETUDIANT");

  const students = await request("/students", {
    token
  });

  check(
    "Etudiant ne peut pas gérer les étudiants",
    students.status,
    403
  );

  const teachers = await request("/teachers", {
    token
  });

  check(
    "Etudiant ne peut pas gérer les enseignants",
    teachers.status,
    403
  );
}

async function testTeacherPermissions(token) {
  console.log("\nPERMISSIONS ENSEIGNANT");

  const students = await request("/students", {
    token
  });

  check(
    "Enseignant ne peut pas gérer les étudiants",
    students.status,
    403
  );

  const teachers = await request("/teachers", {
    token
  });

  check(
    "Enseignant ne peut pas gérer les enseignants",
    teachers.status,
    403
  );
}

async function testAdminPermissions(token) {
  console.log("\nPERMISSIONS ADMINISTRATEUR");

  const students = await request("/students", {
    token
  });

  check(
    "Administrateur consulte les étudiants",
    students.status,
    200
  );

  const teachers = await request("/teachers", {
    token
  });

  check(
    "Administrateur consulte les enseignants",
    teachers.status,
    200
  );

  const options = await request("/options", {
    token
  });

  check(
    "Administrateur consulte les options",
    options.status,
    200
  );
}

// ------------------------------------
// TEST PRINCIPAL
// ------------------------------------

async function main() {
  console.log("====================================");
  console.log("SCHOOL MANAGEMENT SYSTEM");
  console.log("TEST SIGNUP / LOGIN / AUTHORIZATION");
  console.log("====================================");

  // 1. Vérifier le backend
  try {
    const health = await request("/health");

    check("Backend disponible", health.status, 200);
  } catch (error) {
    console.error("Backend inaccessible :", error.message);
    process.exitCode = 1;
    return;
  }

  // 2. Test inscription étudiant
  const student = await signup("student");

  // 3. Test inscription enseignant
  const teacher = await signup("teacher");

  // 4. Une inscription admin publique doit être refusée
  console.log("\nSECURITE INSCRIPTION ADMIN");

  const forbiddenAdmin = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Fake Admin",
      firstName: "Fake",
      lastName: "Admin",
      email: `fake.admin.${Date.now()}@example.com`,
      password: "FakeAdmin123!",
      role: "admin"
    }
  });

  check(
    "Inscription publique administrateur interdite",
    forbiddenAdmin.status,
    400
  );

  // 5. Connexion étudiant
  if (student) {
    const studentToken = await login(student, "student");

    if (studentToken) {
      await testMe(studentToken, "student");
      await testStudentPermissions(studentToken);
    }
  }

  // 6. Connexion enseignant
  if (teacher) {
    const teacherToken = await login(teacher, "teacher");

    if (teacherToken) {
      await testMe(teacherToken, "teacher");
      await testTeacherPermissions(teacherToken);
    }
  }

  // 7. Connexion administrateur préalablement créé
  const admin = {
    email: process.env.TEST_ADMIN_EMAIL || "admin@example.com",
    password: process.env.TEST_ADMIN_PASSWORD || "Admin123!"
  };

  const adminToken = await login(admin, "admin");

  if (adminToken) {
    await testMe(adminToken, "admin");
    await testAdminPermissions(adminToken);
  }

  // 8. Mauvais mot de passe
  console.log("\nTEST MAUVAIS MOT DE PASSE");

  const wrongPassword = await request("/auth/login", {
    method: "POST",
    body: {
      email: admin.email,
      password: "WrongPassword123!"
    }
  });

  check(
    "Refus mauvais mot de passe",
    wrongPassword.status,
    401
  );

  // 9. Résumé
  console.log("\n====================================");
  console.log("RESULTATS FINAUX");
  console.log("====================================");

  console.log("Tests réussis :", passed);
  console.log("Tests échoués :", failed);
  console.log("Total :", passed + failed);

  if (failed === 0) {
    console.log("\nTOUS LES TESTS SONT REUSSIS !");
  } else {
    console.log("\nCERTAINS TESTS ONT ECHOUE.");
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Test error:", error);
  process.exitCode = 1;
});
