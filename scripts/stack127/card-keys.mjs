// Validates card icon/art keys for page publishing metadata scripts.
const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateCardKey(field, key) {
  if (field !== "card_icon_key" && field !== "card_art_key") {
    throw new Error(`Unknown card field: ${field}`);
  }
  if (typeof key !== "string" || !keyPattern.test(key)) {
    throw new Error(`Invalid ${field}: ${key}`);
  }
  return key;
}
