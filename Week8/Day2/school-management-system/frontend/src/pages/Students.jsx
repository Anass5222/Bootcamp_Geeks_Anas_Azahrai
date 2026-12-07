import React from 'react';
import CrudPage from '../components/CrudPage.jsx';

const fields = [
  {
    name: 'firstName',
    label: 'Prénom',
    type: 'text',
    required: true,
    maxLength: 60
  },
  {
    name: 'lastName',
    label: 'Nom',
    type: 'text',
    required: true,
    maxLength: 60
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    required: true
  },
  {
    name: 'age',
    label: 'Âge',
    type: 'number',
    required: true,
    min: 5,
    max: 100
  },
  {
    name: 'level',
    label: 'Niveau',
    type: 'text',
    required: true,
    placeholder: 'Ex. Bachelor 1'
  }
];

const columns = [
  {
    label: 'Étudiant',
    render: student => (
      <strong>
        {student.firstName} {student.lastName}
      </strong>
    )
  },
  { label: 'Email', key: 'email' },
  { label: 'Âge', key: 'age' },
  {
    label: 'Niveau',
    render: student => (
      <span className="tag">{student.level}</span>
    )
  },
  {
    label: 'Cours inscrits',
    render: student => (student.courses || []).length
  }
];

export default function Students() {
  return (
    <CrudPage
      title="Étudiants"
      resource="students"
      description="Créer, rechercher, modifier et gérer les dossiers des étudiants."
      fields={fields}
      columns={columns}
    />
  );
}