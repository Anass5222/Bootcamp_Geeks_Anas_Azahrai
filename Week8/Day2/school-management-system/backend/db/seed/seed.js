import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { connectDatabase } from './src/config/db.js';

import {
  User,
  Student,
  Teacher,
  Course,
  Grade,
  Review,
  Notification
} from './src/models/index.js';

const firstNames = [
  'Youssef', 'Sara', 'Omar', 'Salma', 'Adam',
  'Imane', 'Mehdi', 'Nour', 'Hamza', 'Lina'
];

const lastNames = [
  'Amrani', 'Bennani', 'Alaoui', 'Idrissi', 'Tazi',
  'Fassi', 'Karimi', 'Mansouri', 'Rami', 'Naciri'
];

const specializations = [
  'Mathematics',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'French',
  'Economics',
  'History',
  'Data Science'
];

const courseTitles = [
  'Mathematics I',
  'Programming Fundamentals',
  'Physics',
  'Database Systems',
  'Web Development',
  'Chemistry',
  'English Communication',
  'Statistics',
  'Data Science',
  'Economics'
];

async function seed() {
  await connectDatabase(process.env.MONGO_URI);

  // Attention : ce script vide les collections de test.
  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    Course.deleteMany({}),
    Grade.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const students = await Student.insertMany(
    firstNames.map((firstName, index) => ({
      firstName,
      lastName: lastNames[(index + 3) % 10],
      email: `student${index + 1}@school.test`,
      age: 18 + (index % 7),
      level: ['Bachelor 1', 'Bachelor 2', 'Bachelor 3'][index % 3],
      courses: []
    }))
  );

  const teachers = await Teacher.insertMany(
    firstNames.map((firstName, index) => ({
      firstName,
      lastName: lastNames[index],
      email: `teacher${index + 1}@school.test`,
      specialization: specializations[index]
    }))
  );

  const courses = await Course.insertMany(
    courseTitles.map((title, index) => ({
      title,
      code: `CRS${String(index + 1).padStart(3, '0')}`,
      description: `Course description for ${title}. This is sample data for testing the school portal.`,
      credits: 3 + (index % 2),
      teacher: teachers[index]._id,
      students: [
        students[index]._id,
        students[(index + 1) % 10]._id,
        students[(index + 2) % 10]._id
      ],
      tags: [
        specializations[index].toLowerCase(),
        'semester-1'
      ]
    }))
  );

  for (const course of courses) {
    await Student.updateMany(
      { _id: { $in: course.students } },
      { $addToSet: { courses: course._id } }
    );
  }

  const demoPassword = await bcrypt.hash(
    'SchoolDemo2026!',
    12
  );

  const users = await User.create([
    {
      name: 'School Administrator',
      email: 'admin@school.test',
      password: demoPassword,
      role: 'admin'
    },
    {
      name: `${students[0].firstName} ${students[0].lastName}`,
      email: 'student@school.test',
      password: demoPassword,
      role: 'student',
      studentProfile: students[0]._id
    },
    {
      name: `${teachers[0].firstName} ${teachers[0].lastName}`,
      email: 'teacher@school.test',
      password: demoPassword,
      role: 'teacher',
      teacherProfile: teachers[0]._id
    }
  ]);

  await Promise.all([
    Student.updateOne(
      { _id: students[0]._id },
      { user: users[1]._id }
    ),
    Teacher.updateOne(
      { _id: teachers[0]._id },
      { user: users[2]._id }
    )
  ]);

  await Grade.insertMany(
    students.map((student, index) => ({
      student: student._id,
      course: courses[index]._id,
      score: 10 + ((index * 3) % 11),
      evaluationDate: new Date(Date.now() - index * 86400000)
    }))
  );

  await Review.insertMany([
    {
      student: students[0]._id,
      course: courses[0]._id,
      rating: 5,
      comment: 'Excellent course and clear explanations.'
    },
    {
      student: students[1]._id,
      course: courses[1]._id,
      rating: 4,
      comment: 'Useful practical exercises.'
    },
    {
      student: students[2]._id,
      course: courses[2]._id,
      rating: 5,
      comment: 'Very interesting lessons.'
    }
  ]);

  await Notification.create([
    {
      message: 'Bienvenue dans School Management System.',
      type: 'info'
    },
    {
      message: 'Les données de démonstration ont été installées.',
      type: 'success'
    }
  ]);

  console.log('\nSeed completed successfully.');
  console.log('Admin   : admin@school.test / SchoolDemo2026!');
  console.log('Student : student@school.test / SchoolDemo2026!');
  console.log('Teacher : teacher@school.test / SchoolDemo2026!');
  console.log('Created: 10 students, 10 teachers, 10 courses, 10 grades and 3 reviews.');

  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error('Seed failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});