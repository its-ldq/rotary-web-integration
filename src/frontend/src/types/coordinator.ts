export interface Coordinator {
    id: number;
    firstName: string; 
    lastName: string;
    email: string;
    phone: string;
    profilePictureUrl?: string;
    description?: string;
    district: string;
    roles?: string[];
    mustChangePassword?: boolean;
    camps?: {
        id: number;
        name: string;
        year: number;
    }[];
}
