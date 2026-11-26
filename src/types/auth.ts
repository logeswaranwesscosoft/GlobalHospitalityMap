export interface LoginCredentials {
    username: string;
    email?: string;
    password: string;
}

export interface DocumentItem {
    title: string;
    path?: string;
    file?: string; // For the multipart upload
}

export interface RegisterData {
    name: string;
    email: string;
    phone_number: string;
    password: string;
    OTP_send: string;
    email_otp: string;
    user_type: string;
    company_name: string;
}

export interface RegisterOtpData {
    name: string;
    company_name: string;
    user_type: string;
    file?: File;
    password_confirmation: string;
    phone_number: string;
    password: string;
    email: string;
}

export interface ForgotPasswordData {
    email: string;
}

export interface ResetPasswordData {
    email: string;
    otp: string;
    new_password: string;
    confirm_password: string;
}

export interface ChangePasswordData {
    current_password: string;
    new_password: string;
}

export interface AuthUser {
    id?: string | number;
    name?: string;
    email?: string;
    role?: string;
    avatar?: string;
    phone?: string;
    phone_number?: string;
    user_type?: string;
    company_name?: string;
    [key: string]: any;
}
