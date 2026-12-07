import 'bootstrap/dist/css/bootstrap.min.css';
import Example1 from './components/Example1';
import Example2 from './components/Example2';
import Example3 from './components/Example3';

export default function App() {
  return (
    <main className="container max-w-2xl py-4 space-y-5">
      <section className="space-y-2">
        <h2 className="h5 fw-bold fst-italic mb-2">Example1 Component</h2>
        <Example1 />
      </section>

      <section className="space-y-2">
        <h2 className="h5 fw-bold fst-italic mb-2">Example2 Component</h2>
        <Example2 />
      </section>

      <section className="space-y-2">
        <h2 className="h5 fw-bold fst-italic mb-2">Example3 Component</h2>
        <Example3 />
      </section>
    </main>
  );
}