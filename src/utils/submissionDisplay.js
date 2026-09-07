const displayValue = (field, value) => {
    if (Array.isArray(value)) return value.map(item => displayValue(field, item)).join(', ');
    if (value === null || value === undefined) return '';

    const option = (field?.options || []).find(item => String(item?.value ?? item) === String(value));
    return String(option?.label ?? option ?? value);
};

export const submissionDisplayRows = (data, schema) => {
    const fields = new Map((Array.isArray(schema) ? schema : []).map(field => [String(field.id), field]));

    return Object.entries(data || {}).map(([key, value]) => {
        const field = fields.get(key);
        return {
            key,
            label: field?.label || key,
            value: displayValue(field, value),
        };
    });
};
