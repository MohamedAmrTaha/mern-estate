export const isFilled = (value) => typeof value === "string" && value.trim() !== "";

// "12" -> 12, anything else ("abc", "-1", "1.5") -> null
export const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};
