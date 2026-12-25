import { Request, Response, NextFunction } from 'express';
import { getArticles, getArticleById, getArticleSuggestions } from '../services/article.service';

const buildViewerKey = (req: Request): string => {
  if (req.user?.userId) {
    return `user:${req.user.userId}`;
  }

  // x-forwarded-for의 첫 번째 값은 사용자가 직접 넣을 수 있어 조회수 조작에 쓰일 수 있다.
  // app.ts의 trust proxy 설정으로 계산된 req.ip를 사용한다.
  const ip = req.ip ?? 'unknown';

  const today = new Date().toISOString().slice(0, 10);
  return `ip:${ip}:${today}`;
};

export const getArticlesController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { category, q, sort } = req.query;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));

    const result = await getArticles({
      category: typeof category === 'string' ? category : undefined,
      q: typeof q === 'string' ? q : undefined,
      sort: typeof sort === 'string' ? sort : undefined,
      page,
      limit,
      userId: req.user?.userId,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const getArticleController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const viewerKey = buildViewerKey(req);
    const userId = req.user?.userId;
    const article = await getArticleById(req.params.id as string, viewerKey, userId);

    if (!article) {
      res.status(404).json({ success: false, message: '기사를 찾을 수 없습니다.' });
      return;
    }

    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
};

export const getArticleSuggestionsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const suggestions = await getArticleSuggestions(q);
    res.json({ success: true, data: suggestions });
  } catch (err) {
    next(err);
  }
};
