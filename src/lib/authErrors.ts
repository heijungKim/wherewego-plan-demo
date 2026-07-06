// Supabase Auth(GoTrue)가 돌려주는 에러 메시지는 전부 영문이라, 화면에 그대로
// 보여주면 "Invalid login credentials" 같은 문구가 뜬다. 자주 나오는 메시지를
// 한글로 옮기고, 모르는 메시지는 원문 대신 안전한 일반 문구로 대체한다.
const KNOWN_PATTERNS: [RegExp, string][] = [
  [/invalid login credentials/i, "이메일 또는 비밀번호가 올바르지 않아요."],
  [/email not confirmed/i, "이메일 인증이 필요해요. 메일함을 확인해주세요."],
  [/user already registered/i, "이미 가입된 이메일이에요."],
  [/should be at least 6 characters/i, "비밀번호는 최소 6자 이상이어야 해요."],
  [/new password should be different/i, "새 비밀번호는 기존 비밀번호와 달라야 해요."],
  [/unable to validate email address/i, "이메일 형식이 올바르지 않아요."],
  [/rate limit/i, "요청이 너무 많아요. 잠시 후 다시 시도해주세요."],
  [/network/i, "네트워크 연결을 확인해주세요."],
];

export function translateAuthError(message: string): string {
  const match = KNOWN_PATTERNS.find(([pattern]) => pattern.test(message));
  return match ? match[1] : "문제가 발생했어요. 잠시 후 다시 시도해주세요.";
}
