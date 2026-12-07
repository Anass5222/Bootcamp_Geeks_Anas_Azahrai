import PhotoCard from './PhotoCard.jsx';

export default function PhotoGallery({ photos }) {

  if (photos.length === 0) {

    return (
      <p className="empty-state">
        No photos found.
      </p>
    );

  }

  return (

    <section className="photo-grid">

      {photos.map((photo) => (

        <PhotoCard
          key={photo.id}
          photo={photo}
        />

      ))}

    </section>

  );

}