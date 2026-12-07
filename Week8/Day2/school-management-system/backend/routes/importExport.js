import { Router } from 'express';
import { Student, Notification } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

function csvEscape(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function parseCSVLine(line) {
  const values = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"' && quoted && line[i + 1] === '"') {
      value += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      values.push(value);
      value = '';
    } else {
      value += char;
    }
  }

  values.push(value);
  return values;
}

router.get('/students.csv', asyncHandler(async (req, res) => {
  const students = await Student.find().sort({ lastName: 1 }).lean();
  const header = ['firstName', 'lastName', 'email', 'age', 'level'];

  const lines = [
    header.join(','),
    ...students.map(student =>
      header.map(key => csvEscape(student[key])).join(',')
    )
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="students.csv"'
  );

  res.send(`\uFEFF${lines.join('\r\n')}`);
}));

router.post('/students.csv', asyncHandler(async (req, res) => {
  const csv = req.body.csv;

  if (typeof csv !== 'string' || !csv.trim()) {
    return res.status(400).json({
      message: 'Contenu CSV manquant.'
    });
  }

  const lines = csv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(Boolean);

  const header = parseCSVLine(lines.shift()).map(v => v.trim());

  const required = [
    'firstName',
    'lastName',
    'email',
    'age',
    'level'
  ];

  if (!required.every(key => header.includes(key))) {
    return res.status(400).json({
      message: 'Colonnes requises : firstName,lastName,email,age,level.'
    });
  }

  const records = lines.map(line => {
    const values = parseCSVLine(line);

    const row = Object.fromEntries(
      header.map((key, index) => [key, values[index] ?? ''])
    );

    return {
      firstName: row.firstName.trim(),
      lastName: row.lastName.trim(),
      email: row.email.trim(),
      age: Number(row.age),
      level: row.level.trim()
    };
  }).filter(row =>
    row.firstName &&
    row.lastName &&
    /^\S+@\S+\.\S+$/.test(row.email) &&
    Number.isFinite(row.age) &&
    row.age >= 5 &&
    row.age <= 100 &&
    row.level
  );

  if (!records.length) {
    return res.status(400).json({
      message: 'Aucune ligne valide à importer.'
    });
  }

  const result = await Student.insertMany(records, {
    ordered: false
  });

  await Notification.create({
    message: `${result.length} étudiant(s) importé(s) depuis CSV.`,
    type: 'success'
  });

  res.status(201).json({
    imported: result.length
  });
}));

export default router;