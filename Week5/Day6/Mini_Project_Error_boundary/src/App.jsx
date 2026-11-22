
import React from "react";

import ColumnLeft from "./columns/ColumnLeft.jsx";
import ColumnRight from "./columns/ColumnRight.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";

function App() {
  return (
    <div className="container-fluid main-container">

      <header className="app-header">
        Error boundaries in react
      </header>

      <div className="row content-row">

        <div className="col-md-3 left-section">
          <ColumnLeft />
        </div>

        <div className="col-md-9 right-section">
          <ErrorBoundary>
            <ColumnRight />
          </ErrorBoundary>
        </div>

      </div>
    </div>
  );
}

export default App;

