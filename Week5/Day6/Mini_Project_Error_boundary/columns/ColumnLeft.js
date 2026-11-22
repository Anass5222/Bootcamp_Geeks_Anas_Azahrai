
import React, { useState } from "react";

function ColumnLeft() {
  const [images, setImages] = useState([]);

  const getImages = async () => {
    try {
      const response = await fetch(
        "https://picsum.photos/v2/list?page=1&limit=2"
      );

      const data = await response.json();
      setImages(data);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <h2>Left column</h2>

      <button className="btn btn-primary mt-4" onClick={getImages}>
        Get images
      </button>

      {images.map((image) => (
        <img
          key={image.id}
          src={image.download_url}
          alt={image.author}
          className="img-fluid mt-3"
        />
      ))}
    </div>
  );
}

export default ColumnLeft;

