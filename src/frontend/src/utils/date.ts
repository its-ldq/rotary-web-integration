export const parseLocalDate = (raw?: string | null): Date | null => {
    if (!raw) return null;
    const datePart = raw.split('T')[0];
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
    if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]) - 1;
        const day = Number(match[3]);
        const date = new Date(year, month, day);
        if (!isNaN(date.getTime())) {
            return date;
        }
    }
    const fallback = new Date(raw);
    if (isNaN(fallback.getTime())) return null;
    return fallback;
};

export const formatLocalDate = (raw?: string | null): string => {
    const date = parseLocalDate(raw);
    if (!date) return 'N/A';
    return date.toLocaleDateString();
};

export const getLocalYear = (raw?: string | null): string => {
    const date = parseLocalDate(raw);
    if (!date) return 'Unknown';
    return date.getFullYear().toString();
};
