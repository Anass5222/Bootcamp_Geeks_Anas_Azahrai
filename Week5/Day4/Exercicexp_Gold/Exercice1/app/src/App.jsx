
import CelebrityCard from './CelebrityCard.jsx';

function App() {

  const celebrities = [
    {
      title: "Bob Dylan",
      imageUrl:
        "https://miro.medium.com/max/4800/1*_EDEWvWLREzlAvaQRfC_SQ.jpeg",
      buttonLabel: "Go to Wikipedia",
      buttonUrl: "https://en.wikipedia.org/wiki/Bob_Dylan",
      description:
        "Bob Dylan is an American singer, songwriter and cultural icon who has influenced music for more than five decades.",
    },
    {
      title: "Paul McCartney",
      imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Paul_McCartney_in_October_2018.jpg/250px-Paul_McCartney_in_October_2018.jpg",
      buttonLabel: "Go to Wikipedia",
      buttonUrl: "https://en.wikipedia.org/wiki/Paul_McCartney",
      description:
        "Paul McCartney is an English singer, songwriter, and musician best known as a member of the Beatles.",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 px-6 py-10">

      <h1 className="mb-10 text-center text-3xl font-bold text-gray-800">
        Celebrity Cards
      </h1>

      <div className="mx-auto grid max-w-5xl grid-cols-1 justify-items-center gap-8 md:grid-cols-2">

        {celebrities.map((celebrity) => (
          <CelebrityCard
            key={celebrity.title}
            title={celebrity.title}
            imageUrl={celebrity.imageUrl}
            description={celebrity.description}
            buttonLabel={celebrity.buttonLabel}
            buttonUrl={celebrity.buttonUrl}
          />
        ))}

      </div>
    </div>
  );
}

export default App;
