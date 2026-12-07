import { useEffect, useMemo, useState } from 'react';

import { useParams } from 'react-router-dom';

import { searchPhotos } from '../services/commons.js';

import PhotoGallery from '../components/PhotoGallery.jsx';

import Pagination from '../components/Pagination.jsx';


const categories = {

  mountain: {
    query: 'mountain landscape',
    title: 'Mountain Pictures'
  },

  beaches: {
    query: 'tropical beach ocean',
    title: 'Beach Pictures'
  },

  birds: {
    query: 'wild birds',
    title: 'Bird Pictures'
  },

  food: {
    query: 'food photography',
    title: 'Food Pictures'
  }

};


export default function GalleryPage({ category }) {

  const { query: routeQuery } = useParams();

  const isSearch = Boolean(routeQuery);

  const pageQuery = useMemo(() => {

    if (isSearch) {
      return {
        query: routeQuery,
        title: `Results for "${routeQuery}"`
      };
    }

    return categories[category] || categories.mountain;

  }, [category, isSearch, routeQuery]);


  // React States

  const [page, setPage] = useState(1);

  const [photos, setPhotos] = useState([]);

  const [totalResults, setTotalResults] = useState(0);

  const [hasNext, setHasNext] = useState(false);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');


  // Reset page when category/search changes

  useEffect(() => {
    setPage(1);
  }, [pageQuery.query]);


  // Fetch images

  useEffect(() => {

    const controller = new AbortController();

    async function loadPhotos() {

      setLoading(true);
      setError('');

      try {

        const data = await searchPhotos(
          pageQuery.query,
          page,
          controller.signal
        );

        setPhotos(data.photos);

        setTotalResults(data.total_results);

        setHasNext(Boolean(data.next_page));

      } catch (err) {

        if (err.name !== 'AbortError') {

          console.error(err);

          setError(err.message);

          setPhotos([]);

        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    loadPhotos();

    return () => controller.abort();

  }, [pageQuery.query, page]);


  // Pagination

  function changePage(nextPage) {

    if (nextPage < 1) return;

    if (nextPage > page && !hasNext) return;

    setPage(nextPage);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

  }


  return (

    <section className="gallery-page">

      <div className="section-heading">

        <h1>{pageQuery.title}</h1>

        {!loading && !error && (
          <p>
            {totalResults.toLocaleString()} photos available
          </p>
        )}

      </div>


      {loading && (

        <div className="status-message">

          <span className="loader"></span>

          Loading photos...

        </div>

      )}


      {!loading && error && (

        <div className="error-panel">

          <h3>Unable to load photos</h3>

          <p>{error}</p>

          <button onClick={() => setPage(1)}>
            Try again
          </button>

        </div>

      )}


      {!loading && !error && (

        <PhotoGallery photos={photos} />

      )}


      {!loading && !error && photos.length > 0 && (

        <Pagination
          page={page}
          totalResults={totalResults}
          perPage={30}
          hasNext={hasNext}
          onPageChange={changePage}
        />

      )}

    </section>

  );

}