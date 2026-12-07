import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Header() {

  const [search, setSearch] = useState('');

  const navigate = useNavigate();

  function handleSubmit(event) {

    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/search/${encodeURIComponent(query)}`);

  }

  return (
    <header className="site-header">

      <button
        className="logo"
        onClick={() => navigate('/mountain')}
      >
        SnapShot
      </button>

      <form
        className="search-form"
        onSubmit={handleSubmit}
      >

        <input
          type="search"
          placeholder="Search..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search photos"
        />

        <button type="submit" aria-label="Search">

          <svg viewBox="0 0 24 24">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>

        </button>

      </form>

    </header>
  );
}