
function CelebrityCard({
  title,
  imageUrl,
  description,
  buttonLabel,
  buttonUrl
}) {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">

      <img
        src={imageUrl}
        alt={title}
        className="h-64 w-full object-cover"
      />

      <div className="p-6 text-center">

        <h2 className="mb-3 text-2xl font-bold text-gray-800">
          {title}
        </h2>

        <p className="mb-5 text-gray-600">
          {description}
        </p>

        <a
          href={buttonUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded bg-blue-500 px-5 py-3 text-white hover:bg-blue-700"
        >
          {buttonLabel}
        </a>

      </div>
    </div>
  );
}

export default CelebrityCard;
