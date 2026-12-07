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
    name: 'specialization',
    label: 'Spécialité',
    type: 'text',
    required: true
  }
];

const columns = [
  {
    label: 'Enseignant',
    render: teacher => (
      <strong>
        {teacher.firstName} {teacher.lastName}
      </strong>
    )
  },
  { label: 'Email', key: 'email' },
  {
    label: 'Spécialité',
    render: teacher => (
      <span className="tag">{teacher.specialization}</span>
    )
  }
];

export default function Teachers() {
  return (
    <CrudPage
      title="Enseignants"
      resource="teachers"
      description="Gérer les enseignants et leurs spécialités."
      fields={fields}
      columns={columns}
    />
  );
}