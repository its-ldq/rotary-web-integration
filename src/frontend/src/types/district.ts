export interface District {
    id: number;
    code: string;
    districtName?: string;
    districtDescription?: string;
    countryId: number;
    country?: {
        id: number;
        name: string;
    };
    accessCode?: string;
}

export interface DistrictCreateRequest {
    code: string;
    countryId: number;
}
