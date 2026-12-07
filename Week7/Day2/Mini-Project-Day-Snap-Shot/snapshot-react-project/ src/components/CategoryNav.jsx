import { NavLink } from 'react-router-dom';

const categories = [
  { name: 'Mountain', path: '/mountain' },
  { name: 'Beaches', path: '/beaches' },
  { name: 'Birds', path: '/birds' },
  { name: 'Food', path: '/food' }
];

export default function CategoryNav() {

  return (
    <nav className="category-nav">

      {categories.map((category) => (

        <NavLink
          key={category.path}
          to={category.path}
          className={({ isActive }) =>
            isActive ? 'category-link active' : 'category-link'
          }
        >

          {category.name}

        </NavLink>

      ))}

    </nav>
  );
}