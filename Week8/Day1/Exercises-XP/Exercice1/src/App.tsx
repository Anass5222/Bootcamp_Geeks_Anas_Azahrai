import 'bootstrap/dist/css/bootstrap.min.css';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary';

function HomeScreen() {
  return <h1>Home</h1>;
}

function ProfileScreen() {
  return <h1>Profile Screen</h1>;
}

function ShopScreen(): never {
  throw new Error('ShopScreen crashed intentionally.');
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-vh-100 bg-light">
        <nav
          aria-label="Primary navigation"
          className="navbar navbar-expand navbar-light bg-white border-bottom py-3"
        >
          <div className="container">
            <ul className="nav nav-pills gap-2">
              <li className="nav-item">
                <NavLink to="/" end className="nav-link">
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink to="/profile" className="nav-link">
                  Profile
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink to="/shop" className="nav-link">
                  Shop
                </NavLink>
              </li>
            </ul>
          </div>
        </nav>

        <main className="container py-4">
          <Routes>
            <Route
              path="/"
              element={
                <ErrorBoundary key="home">
                  <HomeScreen />
                </ErrorBoundary>
              }
            />
            <Route
              path="/profile"
              element={
                <ErrorBoundary key="profile">
                  <ProfileScreen />
                </ErrorBoundary>
              }
            />
            <Route
              path="/shop"
              element={
                <ErrorBoundary key="shop">
                  <ShopScreen />
                </ErrorBoundary>
              }
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
