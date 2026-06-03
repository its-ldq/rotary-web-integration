import { type Coordinator } from "./coordinator";

export type CampStatus = 'OPEN' | 'CLOSED' | 'MALE_ONLY' | 'FEMALE_ONLY' | 'CANCELLED' | 'ARCHIVED';

export interface Camp {
    id: number;
    
    name: string;
    description: string;
    ageMin: number;
    ageMax: number;
    dateStart: string;
    dateEnd: string;
    price: string | null;
    globalStatus: CampStatus;
    
    // Local status fields (for district-specific views)
    localStatus?: CampStatus;
    districtId?: number;
    districtCode?: string;
    
    coordinatorId: number;
    coordinatorName: string;
    coordinatorEmail?: string;
    coordinatorDistrictCode?: string;
    coordinatorDistrictName?: string;

    countryId?: number;        
    countryName?: string;       
    country?: string;
    coordinator?: Coordinator;
    imageUrl?: string;
    imageUrls?: string[];
    flyerPdfUrl?: string;
    programPdfUrl?: string;
    status?: CampStatus;
}
