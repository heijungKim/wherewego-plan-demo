export interface PasswordCheck {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  score: number; // 0-4, one point per condition above
  label: "약함" | "보통" | "강함";
  isValid: boolean; // meets the required minimum (special char is bonus-only)
}

export function checkPassword(password: string): PasswordCheck {
  const minLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);
  const score = [minLength, hasLetter, hasNumber, hasSpecial].filter(Boolean).length;
  const label = score <= 2 ? "약함" : score === 3 ? "보통" : "강함";
  return { minLength, hasLetter, hasNumber, hasSpecial, score, label, isValid: minLength && hasLetter && hasNumber };
}
