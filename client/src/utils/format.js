export const formatPrice = (value) => Number(value).toLocaleString('en-US');

export const pluralize = (count, word) => `${count} ${word}${Number(count) === 1 ? '' : 's'}`;
