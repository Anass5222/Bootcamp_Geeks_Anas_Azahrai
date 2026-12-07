export default function Pagination({

  page,
  totalResults,
  perPage,
  hasNext,
  onPageChange

}) {

  const totalPages = Math.max(
    1,
    Math.ceil(totalResults / perPage)
  );

  return (

    <nav className="pagination">

      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
      >
        ← Previous
      </button>

      <span>
        Page {page} / {totalPages}
      </span>

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={!hasNext}
      >
        Next →
      </button>

    </nav>

  );

}