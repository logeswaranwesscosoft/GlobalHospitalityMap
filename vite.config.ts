import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/backend": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/storage": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/api": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/sanctum": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/change_password": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/change_request": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/select_qa_user_edit_report": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/qa_user_approving_edit_repor": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_report_approve": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/action_plan_question": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/autosave": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/update_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/view_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/print_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/reporting_action_plan": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/forgotPassword_otp": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/forgotPassword": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_departments": {
        target: "https://globalhospitalitymap.com/backend/api",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/get_departments/, "/get_departments"),
      },
      "/get_departments_question": {
        target: "https://globalhospitalitymap.com/backend/api",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/get_departments_question/, "/get_departments_question"),
      },
      "/get_hotel_areas": {
        target: "https://globalhospitalitymap.com/backend/api",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/get_hotel_areas/, "/get_hotel_areas"),
      },
      "/get_hotel_areas_question": {
        target: "https://globalhospitalitymap.com/backend/api",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/get_hotel_areas_question/, "/get_hotel_areas_question"),
      },
      "/create_departments": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/update_department": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_department": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_hotel_area": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/update_hotel_area": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_hotel_area": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_question": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/update_question": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_question": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/view_admin": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_admin": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_admin": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_admin": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/view_role_privilege": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_role_privilege": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_role_privilege": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_role_privilege": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/view_privilege": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_users": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/list_all_hotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/list_all_hotel_user": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/list_all_report": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_user_to_hotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/remove_user_from_hotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_hotel_user": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_hotel_user": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/remove_hotel_user": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/user_hotel_update": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/storeUserWithHotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/updateUser": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/deleteUser": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/addHotelToUser": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/updateHotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/deleteHotel": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/view_audit": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/createAudit": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/updateAudit": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/deleteAudit": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/audit_report_question_view_by_department": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/audit_report_question_view_by_hotel_area": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/answer_audit_report_question": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/store_report_data": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_report_data": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/create_before_after": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_before_after": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_before_after": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_before_after": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_summary": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_summary_file": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_summary": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_audit_summary": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_scenario": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_scenario": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_scenario": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_scenarios": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_star_employee": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/edit_star_employee": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_star_employee": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_star_employees": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/star_employe": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/add_payment": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_payments": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/get_payment": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/update_payment": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/delete_payment": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/report_done": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/select_qa_user": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/qa_user_approving": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/report_approve": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/logout": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
      },
      "/login": {
        target: "https://globalhospitalitymap.com",
        changeOrigin: true,
        secure: false,
        bypass: (req) => {
          // Allow client-side React Router navigation for HTML page loads
          if (req.method === "GET" && req.headers.accept?.includes("text/html")) {
            return req.url;
          }
        },
      },
    },
  },
});
