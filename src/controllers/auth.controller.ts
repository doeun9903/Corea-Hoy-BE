import { Request, Response, NextFunction } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import * as authService from '../services/auth.service';
import { JWT_SECRET } from '../lib/env';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * 구글 ID 토큰 검증 및 로그인/회원가입
 * FE에서 직접 구글로부터 받은 id_token을 백엔드로 보냅니다.
 */
export const googleLogin = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id_token } = req.body;

    if (!id_token) {
      res.status(400).json({ message: 'id_token이 필요합니다.' });
      return;
    }

    // 1. 구글 ID 토큰 검증
    const ticket = await client.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    if (!payload || !payload.email) {
      res.status(401).json({ message: '유효하지 않은 구글 토큰입니다.' });
      return;
    }

    // 2. 유저 조회 또는 생성 (JIT)
    const user = await authService.findOrCreateUser({
      email: payload.email,
      sub: payload.sub,
      name: payload.name,
      image: payload.picture,
    });

    // 3. 서비스 자체 JWT 발급
    const accessToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '7d' }, // 예: 7일간 유효
    );

    // 쿠키 설정
    res.cookie('accessToken', accessToken, {
      httpOnly: true, // 브라우저에서 스크립트로 접근 불가 (보안강화)
      secure: true, // sameSite: 'none'을 사용하려면 반드시 true여야 함
      sameSite: 'none', // 크로스 도메인 간 쿠키 전송 허용
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7일 (ms 단위)
    });

    res.status(200).json({
      message: '로그인 성공',
      user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 로그아웃
 * 쿠키에 저장된 accessToken을 삭제합니다.
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  });
  res.status(200).json({ message: '로그아웃 성공' });
};

/**
 * 내 정보 조회 API
 * 자체 발급한 JWT를 통해 유저 정보를 반환합니다.
 */
export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const decodedUser = req.user;

    if (!decodedUser || !decodedUser.email) {
      res.status(401).json({ message: '인증 정보가 없습니다.' });
      return;
    }

    // DB에서 최신 정보 조회
    const user = await authService.findOrCreateUser({
      email: decodedUser.email,
    });

    res.status(200).json({
      message: '유저 정보 조회 성공',
      user,
    });
  } catch (error) {
    next(error);
  }
};
