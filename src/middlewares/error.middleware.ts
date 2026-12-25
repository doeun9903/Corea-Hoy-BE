import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
}

// Express 에러 핸들러는 반드시 파라미터가 4개여야 함
export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void {
  const statusCode = err.statusCode ?? 500;

  // 5xx 오류 메시지에는 Prisma 쿼리, DB 주소 같은 내부 정보가 들어갈 수 있다.
  // 응답에는 일반 문구만 보내고, 원인 파악용 상세 내용(스택 포함)은 서버 로그에만 남긴다.
  // 4xx는 의도적으로 만든 안내 문구라 그대로 보낸다.
  const isServerError = statusCode >= 500;
  const message = isServerError
    ? '서버 오류가 발생했습니다.'
    : err.message || '요청을 처리할 수 없습니다.';

  console.error(`[Error] ${statusCode} ${req.method} ${req.originalUrl}`, err);

  res.status(statusCode).json({
    success: false,
    message,
  });
}
