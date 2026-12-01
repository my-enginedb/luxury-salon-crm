export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return raw;
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function numWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  const parts: string[] = [];
  if (n >= 10_000_000) { parts.push(numWords(Math.floor(n / 10_000_000)) + " Crore"); n %= 10_000_000; }
  if (n >= 100_000) { parts.push(numWords(Math.floor(n / 100_000)) + " Lakh"); n %= 100_000; }
  if (n >= 1_000) { parts.push(numWords(Math.floor(n / 1_000)) + " Thousand"); n %= 1_000; }
  if (n >= 100) { parts.push(numWords(Math.floor(n / 100)) + " Hundred"); n %= 100; }
  if (n > 0) parts.push(n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : ""));
  return parts.join(" ");
}

export function amountInWords(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const rem = paise % 100;
  if (rupees === 0 && rem === 0) return "Zero Rupees Only";
  let result = "";
  if (rupees > 0) result = numWords(rupees) + " Rupees";
  if (rem > 0) {
    if (result) result += " and ";
    result += numWords(rem) + " Paise";
  }
  return result + " Only";
}
