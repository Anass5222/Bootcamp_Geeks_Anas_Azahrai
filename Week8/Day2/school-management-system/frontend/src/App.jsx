
import React from "react";
import TeacherWorkspace from "./pages/TeacherWorkspace.jsx";
import {
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import ProtectedRoute, {
  getDashboardPath
} from "./components/ProtectedRoute.jsx";

import Layout from "./components/Layout.jsx";

import { useAuth } from "./context/AuthContext.jsx";

import Login from "./pages/Login.jsx";
import RoleDashboard from "./pages/RoleDashboard.jsx";

import Students from "./pages/Students.jsx";
import Teachers from "./pages/Teachers.jsx";
import Courses from "./pages/Courses.jsx";
import Grades from "./pages/Grades.jsx";
import Reviews from "./pages/Reviews.jsx";
import Notifications from "./pages/Notifications.jsx";

function HomeRedirect() {
  const { user } = useAuth();

  return (
    <Navigate
      to={getDashboardPath(user?.role)}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<HomeRedirect />} />

          {/* ADMIN */}
          <Route element={
            <ProtectedRoute allowedRoles={["admin"]} />
          }>
            <Route
              path="/admin/dashboard"
              element={<RoleDashboard />}
            />

            <Route path="/students" element={<Students />} />
           <Route
  path="/teacher/dashboard"
  element={<TeacherWorkspace />}
/>
            <Route path="/reviews" element={<Reviews />} />
          </Route>

          {/* TEACHER */}
          <Route element={
            <ProtectedRoute allowedRoles={["teacher"]} />
          }>
            <Route
              path="/teacher/dashboard"
              element={<RoleDashboard />}
            />
          </Route>

          {/* STUDENT */}
          <Route element={
            <ProtectedRoute allowedRoles={["student"]} />
          }>
            <Route
              path="/student/dashboard"
              element={<RoleDashboard />}
            />
          </Route>

          {/* PAGES PARTAGEES */}
          <Route element={
            <ProtectedRoute
              allowedRoles={["admin", "teacher", "student"]}
            />
          }>
            <Route path="/courses" element={<Courses />} />
            <Route path="/grades" element={<Grades />} />
            <Route
              path="/notifications"
              element={<Notifications />}
            />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
