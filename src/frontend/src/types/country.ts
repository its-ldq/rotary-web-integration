export interface Country {
    id: number;
    name: string;
    pdfVisible?: boolean;
}

export interface CountryCreateRequest {
    name: string;
    pdfVisible?: boolean;
}
