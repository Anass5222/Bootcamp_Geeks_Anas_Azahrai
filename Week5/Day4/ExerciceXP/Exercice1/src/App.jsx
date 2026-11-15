function App() {
  const myElement = <h1>I Love JSX!</h1>;
  const sum = 5 + 5;

  return (
    <div>
      <p>Hello World!</p>

      {myElement}

      <p>React is {sum} times better with JSX</p>
    </div>
  );
}

export default App;
