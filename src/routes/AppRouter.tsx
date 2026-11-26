import { BrowserRouter, Routes, Route } from "react-router-dom";
import RootLayout from "@/layouts/RootLayout";
import HomePage from "@/pages/HomePage";
import MapPage from "@/pages/MapPage";
import VenuesPage from "@/pages/VenuesPage";
import VenueDetailPage from "@/pages/VenueDetailPage";
import ProfilePage from "@/pages/ProfilePage";
import SettingsPage from "@/pages/SettingsPage";
import LoginPage from "@/pages/LoginPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import { RequireAuth, RedirectIfAuthenticated } from "@/routes/AuthGuard";
import NotFoundPage from "@/pages/NotFoundPage";
import GlobalReport from "@/pages/Smart/Global-Report";
import SaudiReport from "@/pages/Smart/Saudi-Report";

// Admin Module & Pages
import {
  AdminLayout,
  AllQuestionPage,
  DashboardPage,
  AllEmployeePage,
  AllHotelAdminPage,
  HotelAuditListPage,
  AuditReportFormPage,
  AllPaymentListPage,
  AllApplicationsPage,
  MyAuditPage,
  BlogManagementPage,
  GlobalTeamPage,
} from "@/pages/Admin";

// Hotel Module & Pages
import HotelLayout from "@/layouts/HotelLayout";
import {
  HotelDashboardPage,
  HotelListPage,
  HotelEmployeePage,
  HotelAuditListPage as HotelAuditListHotelPage,
  HotelActionPlanPage,
  ActionPlanQuestionsFormPage,
} from "@/pages/Hotels";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Standalone full-screen Landing route */}
        <Route path="/" element={<HomePage />} />

        {/* Guest-only Auth routes (redirect to dashboard if already logged in) */}
        <Route element={<RedirectIfAuthenticated />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="/reset-password"
            element={<ForgotPasswordPage initialStep="reset" />}
          />
        </Route>

        {/* Smart Performance Reports */}
        <Route path="/smart/global" element={<GlobalReport />} />
        <Route path="/smart/global/:auditId" element={<GlobalReport />} />
        <Route path="/smart/saudi" element={<SaudiReport />} />
        <Route path="/smart/saudi/:auditId" element={<SaudiReport />} />

        {/* Protected Admin / Management View routes */}
        <Route element={<RequireAuth allowedRole="admin" />}>
          <Route path="/managementView" element={<AdminLayout />}>
            <Route index element={<AllQuestionPage />} />
            <Route path="all-question" element={<AllQuestionPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="employees" element={<AllEmployeePage />} />
            <Route path="hotel-admins" element={<AllHotelAdminPage />} />
            <Route path="audits" element={<HotelAuditListPage />} />
            <Route path="audit_report_form" element={<AuditReportFormPage />} />
            <Route path="payments" element={<AllPaymentListPage />} />
            <Route path="applications" element={<AllApplicationsPage />} />
            <Route path="my-audits" element={<MyAuditPage />} />
            <Route path="blogs" element={<BlogManagementPage />} />
            <Route path="team" element={<GlobalTeamPage />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AllQuestionPage />} />
            <Route path="all-question" element={<AllQuestionPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="employees" element={<AllEmployeePage />} />
            <Route path="hotel-admins" element={<AllHotelAdminPage />} />
            <Route path="audits" element={<HotelAuditListPage />} />
            <Route path="audit_report_form" element={<AuditReportFormPage />} />
            <Route path="payments" element={<AllPaymentListPage />} />
            <Route path="applications" element={<AllApplicationsPage />} />
            <Route path="my-audits" element={<MyAuditPage />} />
            <Route path="blogs" element={<BlogManagementPage />} />
            <Route path="team" element={<GlobalTeamPage />} />
          </Route>

          <Route path="/audit_report_form" element={<AdminLayout />}>
            <Route index element={<AuditReportFormPage />} />
          </Route>
        </Route>

        {/* Protected Hotel Module routes */}
        <Route element={<RequireAuth allowedRole="hotel" />}>
          <Route path="/hotel" element={<HotelLayout />}>
            <Route index element={<HotelDashboardPage />} />
            <Route path="dashboard" element={<HotelDashboardPage />} />
            <Route path="hotels" element={<HotelListPage />} />
            <Route path="hotel-list" element={<HotelListPage />} />
            <Route path="employees" element={<HotelEmployeePage />} />
            <Route path="hotel-employe" element={<HotelEmployeePage />} />
            <Route path="audits" element={<HotelAuditListHotelPage />} />
            <Route path="audit-list" element={<HotelAuditListHotelPage />} />
            <Route path="action-plan" element={<HotelActionPlanPage />} />
            <Route path="hotel-action-plan" element={<HotelActionPlanPage />} />
            <Route path="action-plan-questions-form" element={<ActionPlanQuestionsFormPage />} />
            <Route path="action-plan-questions-form/:auditId" element={<ActionPlanQuestionsFormPage />} />
          </Route>

          <Route path="/action-plan-questions-form" element={<HotelLayout />}>
            <Route index element={<ActionPlanQuestionsFormPage />} />
            <Route path=":auditId" element={<ActionPlanQuestionsFormPage />} />
          </Route>

          {/* Direct /dashboard route as seen in screenshot */}
          <Route path="/dashboard" element={<HotelLayout />}>
            <Route index element={<HotelDashboardPage />} />
          </Route>
        </Route>

        {/* All pages share the RootLayout (nav bar + <Outlet />) */}
        <Route element={<RootLayout />}>
          <Route path="/map" element={<MapPage />} />
          <Route path="/venues" element={<VenuesPage />} />
          <Route path="/venues/:id" element={<VenueDetailPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        {/* 404 catch-all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
