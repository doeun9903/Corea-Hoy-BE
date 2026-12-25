// 반드시 있어야 하는 환경변수를 읽는다.
// 값이 없으면 기본값으로 대충 넘어가지 않고 서버 시작 단계에서 바로 실패시킨다.
// (예전에는 JWT_SECRET이 없으면 'fallback-secret'을 써서, 누구나 토큰을 위조할 수 있었다)
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `환경변수 ${name}이(가) 설정되지 않았습니다. .env 또는 배포 환경변수를 확인하세요.`,
    );
  }
  return value;
}

export const JWT_SECRET = requireEnv('JWT_SECRET');
