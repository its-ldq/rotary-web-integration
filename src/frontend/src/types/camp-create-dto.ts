export interface CampCreateDto {
    name: string;
    description: string;
    
    dateStart: string | null;
    dateEnd: string | null;
    ageMin: number;
    ageMax: number;
    price: string | null;

    coordinatorId: number;
    countryId: number;  

    imageUrl?: string;
    imageUrls?: string[];
    flyerPdfUrl?: string;
    programPdfUrl?: string;

    status?: 'OPEN' | 'CLOSED' | 'MALE_ONLY' | 'FEMALE_ONLY' | 'CANCELLED' | 'ARCHIVED';
}
