const DIGITS = "0123456789";
const LETTERS = "abcdefghijklmnopqrstuvwxyz";

export const MIN_NICKNAME_LENGTH = 2;
export const MAX_NICKNAME_LENGTH = 8;
export const MIN_PASSWORD_LENGTH = 6;
export const EXAMPLE_FULL_USERNAME = "marko_99xmisxm";

const TAKEN_USERNAMES = new Set<string>(["leon_11kjl2", "marko_99abcd"]);

function randomFrom(chars: string, count: number): string {
  let out = "";
  for (let i = 0; i < count; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateNicknameSuffix(
  digitCount = 2,
  letterCount = 4,
): string {
  return `${randomFrom(DIGITS, digitCount)}${randomFrom(LETTERS, letterCount)}`;
}

export function hasNicknameSuffix(value: string): boolean {
  return /_[0-9]{2}[a-z]{4}(_[a-z0-9]+)?$/.test(value.trim());
}

export function normalizeUsernameInput(rawValue: string): string {
  const cleaned = rawValue.trim().toLowerCase();
  if (!cleaned) return "";
  if (cleaned.includes("@")) {
    return cleaned.split("@")[0].replace(/[^a-z0-9_]/g, "");
  }
  return cleaned.replace(/^@+/, "").replace(/\s+/g, "");
}

/**
 Nadimak: samo slova, min 2 i max 8 znakova.
 */
export function validateNicknameInput(rawValue: string): {
  isValid: boolean;
  errors: string[];
  nickname: string;
} {
  const errors: string[] = [];
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return { isValid: false, errors: [], nickname: "" };
  }

  if (trimmed.length < MIN_NICKNAME_LENGTH) {
    errors.push(`Potrebno najmanje ${MIN_NICKNAME_LENGTH} slova.`);
  }
  if (trimmed.length > MAX_NICKNAME_LENGTH) {
    errors.push(`Ne može više od ${MAX_NICKNAME_LENGTH} znakova.`);
  }
  if (/[0-9]/.test(trimmed)) {
    errors.push("Zabranjeno koristiti brojeve.");
  }
  if (/\s/.test(trimmed)) {
    errors.push("Zabranjeno koristiti razmake.");
  }
  if (/[^a-zA-Z0-9\s]/.test(trimmed)) {
    errors.push(
      "Zabranjeno koristiti točke, donje crte i bilo kakve posebne znakove.",
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    nickname: trimmed,
  };
}

/**
 * Provjerava email tek pri predaji forme.
 */
export function validateEmailInput(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (!emailRegex.test(trimmed)) {
    return "Unesi ispravnu email adresu\n(npr. ime@domena.com).";
  }

  return null;
}

/**
 * Provjerava minimalnu duljinu lozinke.
 */
export function validatePasswordInput(rawPassword: string): string | null {
  if (!rawPassword) return null;

  if (rawPassword.length < MIN_PASSWORD_LENGTH) {
    return `Lozinka mora imati najmanje ${MIN_PASSWORD_LENGTH} znakova.`;
  }

  return null;
}

/**
 * Kasniji korak (npr. na profilu):
 * dodaje _brojbrojslovoslovo i izbjegava zauzete kombinacije.
 */
export async function attachNicknameSuffix(
  rawNickname: string,
  isTaken: (candidate: string) => Promise<boolean> | boolean = (candidate) =>
    TAKEN_USERNAMES.has(candidate),
): Promise<string> {
  const base =
    rawNickname
      .trim()
      .toLowerCase()
      .replace(/[^a-z]/g, "")
      .slice(0, MAX_NICKNAME_LENGTH) || "korisnik";

  for (let i = 0; i < 25; i++) {
    const candidate = `${base}_${generateNicknameSuffix()}`;
    if (!(await isTaken(candidate))) {
      return candidate;
    }
  }

  return `${base}_${generateNicknameSuffix()}_${Date.now().toString(36).slice(-2)}`;
}
