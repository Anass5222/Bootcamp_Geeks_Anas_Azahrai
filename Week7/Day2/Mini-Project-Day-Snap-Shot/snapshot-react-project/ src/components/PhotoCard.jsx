export default function PhotoCard({ photo }) {

  const imageUrl =
    photo.src?.large ||
    photo.src?.medium ||
    photo.src?.original;

  return (

    <article className="photo-card">

      <a
        className="photo-link"
        href={photo.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`View ${photo.alt}`}
      >

        <img
          src={imageUrl}
          alt={photo.alt || 'Photo'}
          loading="lazy"
        />

        <div className="photo-overlay">

          <span>
            {photo.photographer}
          </span>

          <span className="open-photo">
            ↗
          </span>

        </div>

      </a>

      <div className="photo-credit">
        {photo.license}
      </div>

    </article>

  );

}