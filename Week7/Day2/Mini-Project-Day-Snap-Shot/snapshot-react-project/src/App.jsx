import { Navigate, Route, Routes } from 'react-router-dom';

import Header from '../ src/components/Header.jsx';
import CategoryNav from '../ src/components/CategoryNav.jsx';
import Footer from '../ src/components/Footer.jsx';

import GalleryPage from '../ src/pages/GalleryPage.jsx';
import NotFound from '../ src/pages/NotFound.jsx';

export default function App() {

  return (
    <div className="app">

      <Header />

      <CategoryNav />

      <main className="main-content">

        <Routes>

          <Route
            path="/"
            element={<Navigate to="/mountain" replace />}
          />

          <Route
            path="/mountain"
            element={<GalleryPage category="mountain" />}
          />

          <Route
            path="/beaches"
            element={<GalleryPage category="beaches" />}
          />

          <Route
            path="/birds"
            element={<GalleryPage category="birds" />}
          />

          <Route
            path="/food"
            element={<GalleryPage category="food" />}
          />

          <Route
            path="/search/:query"
            element={<GalleryPage />}
          />

          <Route
            path="*"
            element={<NotFound />}
          />

        </Routes>

      </main>

      <Footer />

    </div>
  );
}

