
function App() {
  const planets = [
    "Mars",
    "Venus",
    "Jupiter",
    "Earth",
    "Saturn",
    "Neptune",
  ];

  return (
    <div className="min-h-screen bg-white p-6">

      <h1 className="text-3xl font-bold text-left mt-6">
        Planets List
      </h1>

      <ul className="max-w-md mt-6 text-left">
        {planets.map((planet) => (
          <li
            key={planet}
            className="border border-gray-300 p-3 mb-2 rounded bg-gray-100"
          >
            {planet}
          </li>
        ))}
      </ul>

    </div>
  );
}

export default App;


