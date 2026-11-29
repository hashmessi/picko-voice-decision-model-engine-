const INDIAN_PHONE_REGEX =
  /(?:\+91[\s-]?)?(?:0[\s-]?)?[6-9]\d{2}[\s-]?\d{3}[\s-]?\d{4}\b|(?:\+91[\s-]?)?(?:0[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
const GENERIC_TEN_DIGIT_REGEX = /\b\d{10}\b/g;
const UPI_ID_REGEX =
  /\b[a-zA-Z0-9._-]{2,}@(?:ok(?:icici|hdfcbank|axis|sbi|bizaxis)|ybl|ibl|axl|paytm|upi|apl|icici|sbi|hdfcbank|kotak|indus|fam|naviaxis|ptyes|ptaxis|airtel|jio|freecharge|slice|barodampay|federal|yesbank)\b/gi;
const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

/**
 * Strips phone numbers, UPI handles, and email addresses before any server log or telemetry.
 * Preserves rupee amounts (e.g. "Rs 80", "₹80") and transit/time numbers.
 */
export function stripPiiForLogging(input: string): string {
  return input
    .replace(UPI_ID_REGEX, "[REDACTED_UPI]")
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(INDIAN_PHONE_REGEX, "[REDACTED_PHONE]")
    .replace(GENERIC_TEN_DIGIT_REGEX, "[REDACTED_NUMBER]");
}
