import React from 'react';
import CrudPage from '../components/CrudPage.jsx';

const fields = [
  {
    name: 'title',
    label: 'Titre du cours',
    type: 'text',
    required: true,
    maxLength: 120
  },
  {
    name: 'code',
    label: 'Code du cours',
    type: 'text',
    required: true,
    placeholder: 'Ex. WEB201'
  },
  {
    name: 'description',
    label: 'Description',
    type: 'textarea',
    wide: true,
    maxLength: 2000
  },
  {
    name: 'credits',
    label: 'Crédits',
    type: 'number',
    required: true,
    min: 1,
    max: 30,
    defaultValue: 3
  },
  {
    name: 'teacher',
    label: 'Enseignant responsable',
    type: 'select',
    optionsKey: 'teachers',
    required: true,
    optionLabel: teacher =>
      `${teacher.firstName} ${teacher.lastName}`
  },
  {
    name: 'students',
    label: 'Étudiants inscrits',
    type: 'multiselect',
    optionsKey: 'students',
    wide: true,
    optionLabel: student =>
      `${student.firstName} ${student.lastName} (${student.email})`,
    help: 'Maintiens Cmd (Mac) ou Ctrl (Windows) pour sélectionner plusieurs étudiants.'
  },
  {
    name: 'tags',
    label: 'Tags',
    type: 'tags',
    placeholder: 'Ex. informatique, semestre-1',
    help: 'Sépare les tags par des virgules.'
  },
  {
    name: 'image',
    label: 'Image du cours (facultatif)',
    type: 'file',
    help: 'Image JPG, PNG ou WebP, maximum 3 Mo.'
  }
];

const columns = [
  {
    label: 'Cours',
    render: course => (
      <div className="course-cell">
        {course.image && (
          <img
            src={course.image}
            alt=""
          />
        )}

        <div>
          <strong>{course.title}</strong>
          <small>
            {course.description?.slice(0, 55) || 'Aucune description'}
          </small>
        </div>
      </div>
    )
  },
  {
    label: 'Code',
    render: course => (
      <span className="tag">{course.code}</span>
    )
  },
  {
    label: 'Enseignant',
    render: course => course.teacher
      ? `${course.teacher.firstName} ${course.teacher.lastName}`
      : 'Non attribué'
  },
  {
    label: 'Étudiants',
    render: course => (course.students || []).length
  },
  { label: 'Crédits', key: 'credits' }
];

export default function Courses() {
  return (
    <CrudPage
      title="Cours"
      resource="courses"
      description="Gérer le catalogue, les enseignants, les inscriptions et les tags."
      fields={fields}
      columns={columns}
    />
  );
}