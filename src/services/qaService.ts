import api from "@/lib/api";

export interface SelectQaUserPayload {
  audit_id: number | string;
  qa_id: number | string;
}

export interface QaUserApprovingPayload {
  audit_id: number | string;
}

export interface QaResponse {
  message?: string;
  status?: boolean | string | number;
  data?: any;
  [key: string]: any;
}

export const qaService = {
  /**
   * Assign / Select QA user for an audit
   * POST /select_qa_user
   * Handles FormData, JSON, and Query parameters with aliases (audit_id, id, qa_id, qa_user_id)
   * to ensure compatibility with PHP/Laravel controllers.
   */
  selectQaUser: async (payload: SelectQaUserPayload): Promise<QaResponse> => {
    const auditId = payload.audit_id;
    const qaId = payload.qa_id;

    // Strategy 1: FormData with URL query parameters (matches PHP $_POST / Input::get)
    try {
      const formData = new FormData();
      formData.append("audit_id", String(auditId));
      formData.append("id", String(auditId));
      formData.append("qa_id", String(qaId));
      formData.append("qa_user_id", String(qaId));
      formData.append("user_id", String(qaId));

      const formRes = await api.post(
        `/select_qa_user?audit_id=${auditId}&id=${auditId}&qa_id=${qaId}`,
        formData,
        {
          headers: {
            Accept: "*/*",
            "X-CSRF-TOKEN": "",
          },
        }
      );

      if (formRes.data && formRes.data.success !== false) {
        return formRes.data;
      }
      // If error was NOT "not found", return it
      if (
        formRes.data?.success === false &&
        !String(formRes.data?.message || "").includes("not found")
      ) {
        return formRes.data;
      }
    } catch (formErr: any) {
      console.warn("selectQaUser FormData attempt notice:", formErr?.response?.data || formErr?.message);
    }

    // Strategy 2: JSON body with all parameter aliases
    try {
      const jsonRes = await api.post(
        `/select_qa_user?audit_id=${auditId}&id=${auditId}&qa_id=${qaId}`,
        {
          audit_id: Number(auditId),
          id: Number(auditId),
          auditId: Number(auditId),
          qa_id: Number(qaId),
          qa_user_id: Number(qaId),
          user_id: Number(qaId),
        },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "*/*",
            "X-CSRF-TOKEN": "",
          },
        }
      );

      if (jsonRes.data && jsonRes.data.success !== false) {
        return jsonRes.data;
      }

      // If JSON returned "not found", try Strategy 3: URL-encoded parameters
      if (
        jsonRes.data &&
        jsonRes.data.success === false &&
        String(jsonRes.data.message || "").includes("not found")
      ) {
        const urlParams = new URLSearchParams();
        urlParams.append("audit_id", String(auditId));
        urlParams.append("id", String(auditId));
        urlParams.append("qa_id", String(qaId));
        urlParams.append("qa_user_id", String(qaId));

        const encRes = await api.post("/select_qa_user", urlParams, {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "*/*",
            "X-CSRF-TOKEN": "",
          },
        });
        if (encRes.data && encRes.data.success !== false) {
          return encRes.data;
        }
      }

      return jsonRes.data;
    } catch (jsonErr: any) {
      if (jsonErr?.response?.data) {
        return jsonErr.response.data;
      }
      throw jsonErr;
    }
  },

  /**
   * QA user approving action
   * POST /qa_user_approving
   * Body: { audit_id: 10, id: 10 }
   */
  qaUserApproving: async (payload: QaUserApprovingPayload): Promise<QaResponse> => {
    const auditId = payload.audit_id;

    const res = await api.post(
      `/qa_user_approving`,
      {
        audit_id: Number(auditId),
        id: Number(auditId),
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "*/*",
          "X-CSRF-TOKEN": "",
        },
      }
    );
    return res.data;
  },

  /**
   * Report approve endpoint
   * POST /report_approve/{audit_id}
   */
  reportApprove: async (auditId: number | string): Promise<QaResponse> => {
    const res = await api.post(
      `/report_approve/${auditId}`,
      {},
      {
        headers: {
          Accept: "*/*",
          "X-CSRF-TOKEN": "",
        },
      }
    );
    return res.data;
  },

  /**
   * Approve audit helper
   */
  approveAudit: async (auditId: number | string): Promise<QaResponse> => {
    return await qaService.reportApprove(auditId);
  },

  /**
   * Status 6: Select QA User for Edit Report
   * POST /select_qa_user_edit_report
   * Body: { audit_id: 10, qa_id: 5 }
   */
  selectQaUserEditReport: async (payload: SelectQaUserPayload): Promise<QaResponse> => {
    const auditId = Number(payload.audit_id);
    const qaId = Number(payload.qa_id);

    const res = await api.post(
      "/select_qa_user_edit_report",
      {
        audit_id: auditId,
        qa_id: qaId,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "*/*",
          "X-CSRF-TOKEN": "",
        },
      }
    );
    return res.data;
  },

  /**
   * Status 7: QA User Approving Edit Report
   * POST /qa_user_approving_edit_repor
   * Body: { audit_id: 10 }
   */
  qaUserApprovingEditReport: async (payload: QaUserApprovingPayload): Promise<QaResponse> => {
    const auditId = Number(payload.audit_id);

    const res = await api.post(
      "/qa_user_approving_edit_repor",
      {
        audit_id: auditId,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "*/*",
          "X-CSRF-TOKEN": "",
        },
      }
    );
    return res.data;
  },

  /**
   * Status 8: Final Report Approve (Edit Report Approve)
   * POST /edit_report_approve/{audit_id}
   */
  editReportApprove: async (auditId: number | string): Promise<QaResponse> => {
    const res = await api.post(
      `/edit_report_approve/${auditId}`,
      {},
      {
        headers: {
          Accept: "*/*",
          "X-CSRF-TOKEN": "",
        },
      }
    );
    return res.data;
  },
};

export const QAService = qaService;
export default qaService;
