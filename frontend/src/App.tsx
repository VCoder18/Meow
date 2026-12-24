import { Route, Routes } from "react-router-dom";

import { HomeRedirect, Protected } from "./Shell";
import CompanyDashboardPage from "./pages/CompanyDashboard";
import CompanyProfilePage from "./pages/CompanyProfile";
import LoginPage from "./pages/Login";
import MyApplicationsPage from "./pages/MyApplications";
import OfferDetailPage from "./pages/OfferDetail";
import OfferEditorPage from "./pages/OfferEditor";
import OffersPage from "./pages/Offers";
import PipelinePage from "./pages/Pipeline";
import RegisterPage from "./pages/Register";
import CandidatePage from "./pages/Candidate";
import StudentProfilePage from "./pages/StudentProfile";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<Protected role="student" />}>
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/offers/:offerId" element={<OfferDetailPage />} />
        <Route path="/applications" element={<MyApplicationsPage />} />
        <Route path="/profile" element={<StudentProfilePage />} />
      </Route>

      <Route element={<Protected role="company" />}>
        <Route path="/company" element={<CompanyDashboardPage />} />
        <Route path="/company/offers/new" element={<OfferEditorPage />} />
        <Route path="/company/offers/:offerId/edit" element={<OfferEditorPage />} />
        <Route path="/company/offers/:offerId/applications" element={<PipelinePage />} />
        <Route path="/company/applications/:applicationId" element={<CandidatePage />} />
        <Route path="/company/profile" element={<CompanyProfilePage />} />
      </Route>

      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
