export interface User {
    id: number;
    email: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    roles?: string[];
    profilePictureUrl?: string;
    mustChangePassword?: boolean;
}
