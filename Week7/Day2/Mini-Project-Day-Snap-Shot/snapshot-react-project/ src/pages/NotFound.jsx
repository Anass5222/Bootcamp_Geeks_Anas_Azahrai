import { Link } from 'react-router-dom';

export default function NotFound() {

  return (

    <section className="not-found">

      <h1>404</h1>

      <h2>Page not found</h2>

      <p>This page does not exist.</p>

      <Link to="/mountain">
        Back to SnapShot
      </Link>

    </section>

  );

}