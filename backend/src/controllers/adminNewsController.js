import { getDb } from '../config/database.js';
import { randomUUID } from 'crypto';
import { logAdminAction } from './adminController.js';

const CATEGORIES = {
  news: 'Tin tức',
  promotion: 'Ưu đãi',
  event: 'Sự kiện'
};

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function parsePaging(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

export async function listAdminArticles(req, res) {
  try {
    const db = await getDb();
    const { page, limit, offset } = parsePaging(req.query);
    const where = [];
    const params = [];

    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where.push('(title LIKE ? OR summary LIKE ? OR slug LIKE ?)');
      params.push(term, term, term);
    }
    if (req.query.category && CATEGORIES[req.query.category]) {
      where.push('category = ?');
      params.push(req.query.category);
    }
    if (req.query.status && ['draft', 'published', 'archived'].includes(req.query.status)) {
      where.push('status = ?');
      params.push(req.query.status);
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = (await db.get(`SELECT COUNT(*) AS count FROM articles ${clause}`, ...params)).count;
    const articles = await db.all(`
      SELECT id, slug, title, summary, category, thumbnail, author, status, published_at, created_at, updated_at
      FROM articles ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?
    `, ...params, limit, offset);

    res.json({
      success: true,
      data: {
        articles,
        pagination: {
          page, limit, total,
          totalPages: total === 0 ? 0 : Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Admin list articles error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function createAdminArticle(req, res) {
  try {
    const db = await getDb();
    const { title, summary, content, category, thumbnail, author, status } = req.body || {};
    const baseSlug = slugify(req.body.slug) || slugify(title) || randomUUID().slice(0, 8);
    let slug = baseSlug;
    let suffix = 1;
    while (await db.get('SELECT id FROM articles WHERE slug = ?', slug)) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    const id = randomUUID();
    const finalStatus = status || 'draft';
    const publishedAt = finalStatus === 'published' ? new Date().toISOString() : null;
    await db.run(`
      INSERT INTO articles (id, slug, title, summary, content, category, thumbnail, author, status, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, id, slug, title.trim(), (summary || '').trim() || null, content.trim(), category,
      (thumbnail || '').trim() || null, (author || '').trim() || null, finalStatus, publishedAt);

    const article = await db.get('SELECT * FROM articles WHERE id = ?', id);
    await logAdminAction(req, 'article.create', 'article', id, `${title.trim()} (${finalStatus})`);
    res.status(201).json({ success: true, message: 'Đã tạo bài viết', data: { article } });
  } catch (error) {
    console.error('Admin create article error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function updateAdminArticle(req, res) {
  try {
    const db = await getDb();
    const { articleId } = req.params;
    const current = await db.get('SELECT * FROM articles WHERE id = ?', articleId);
    if (!current) {
      return res.status(404).json({ success: false, error: 'ARTICLE_NOT_FOUND', message: 'Không tìm thấy bài viết' });
    }

    const { title, summary, content, category, thumbnail, author, status } = req.body || {};
    const nextStatus = status || current.status;
    let publishedAt = current.published_at;
    if (nextStatus === 'published' && !publishedAt) publishedAt = new Date().toISOString();

    await db.run(`
      UPDATE articles
      SET title = ?, summary = ?, content = ?, category = ?, thumbnail = ?, author = ?,
          status = ?, published_at = ?, updated_at = datetime('now')
      WHERE id = ?
    `, title.trim(), (summary || '').trim() || null, content.trim(), category,
      (thumbnail || '').trim() || null, (author || '').trim() || null,
      nextStatus, publishedAt, articleId);

    const article = await db.get('SELECT * FROM articles WHERE id = ?', articleId);
    await logAdminAction(req, 'article.update', 'article', articleId, `${title.trim()} (${nextStatus})`);
    res.json({ success: true, message: 'Đã cập nhật bài viết', data: { article } });
  } catch (error) {
    console.error('Admin update article error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function deleteAdminArticle(req, res) {
  try {
    const db = await getDb();
    const { articleId } = req.params;
    const current = await db.get('SELECT id, title FROM articles WHERE id = ?', articleId);
    if (!current) {
      return res.status(404).json({ success: false, error: 'ARTICLE_NOT_FOUND', message: 'Không tìm thấy bài viết' });
    }
    await db.run('DELETE FROM articles WHERE id = ?', articleId);
    await logAdminAction(req, 'article.delete', 'article', articleId, current.title);
    res.json({ success: true, message: 'Đã xóa bài viết' });
  } catch (error) {
    console.error('Admin delete article error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}
