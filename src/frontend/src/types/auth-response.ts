export interface AuthResponse {
    accessToken: string; 
    refreshToken: string | null;
    username: string;
    authorities: string[];
    type: string;
    userId?: number; 
}
