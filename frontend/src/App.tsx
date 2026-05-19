import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { HomePage } from "./pages/HomePage";

/**
 * DataLy frontend — consumes API only; does not process CSV files locally.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/datasets/:datasetId" element={<DashboardPage />} />
      </Route>
    </Routes>
  );
}
