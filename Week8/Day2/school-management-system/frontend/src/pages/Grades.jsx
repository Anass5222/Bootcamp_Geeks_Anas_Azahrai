import React from 'react';
import CrudPage from '../components/CrudPage.jsx';

const fields = [
  {
    name: 'student',
    label: 'Étudiant',
    type: 'select',
    optionsKey: 'students',
    required: true,
    optionLabel: student =>
      `${student.firstName} ${student.lastName}`
  },
  {
    name: 'course',
    label: 'Cours',
    type: 'select',
    optionsKey: 'courses',
    required: true,
    optionLabel: course =>
      `${course.code} — ${course.title}`
  },
  {
    name: 'score',
    label: 'Note sur 20',
    type: 'number',
    required: true,
    min: 0,
    max: 20,
    step: '0.25'
  },
  {
    name: 'evaluationDate',
    label: 'Date d’évaluation',
    type: 'date',
    required: true,
    defaultValue: new Date().toISOString().slice(0, 10)
  }
];

const columns = [
  {
    label: 'Étudiant',
    render: grade => grade.student
      ? (
        <strong>
          {grade.student.firstName} {grade.student.lastName}
        </strong>
      )
      : '—'
  },
  {
    label: 'Cours',
    render: grade => grade.course?.title || '—'
  },
  {
    label: 'Résultat',
    render: grade => (
      <span className={`score ${grade.score >= 10 ? 'pass' : 'fail'}`}>
        {grade.score}/20
      </span>
    )
  },
  {
    label: 'Date',
    render: grade => grade.evaluationDate
      ? new Date(grade.evaluationDate).toLocaleDateString('fr-FR')
      : '—'
  }
];

export default function Grades() {
  return (
    <CrudPage
      title="Notes"
      resource="grades"
      description="Enregistrer et suivre les résultats des étudiants."
      fields={fields}
      columns={columns}
    />
  );
}