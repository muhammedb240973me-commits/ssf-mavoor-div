import { Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PassPage from "./pages/PassPage";
import CheckinPage from "./pages/CheckinPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/pass/:id" element={<PassPage />} />
      <Route path="/checkin" element={<CheckinPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}