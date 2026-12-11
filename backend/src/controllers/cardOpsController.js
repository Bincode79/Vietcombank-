import crypto from 'crypto';
import { getDb } from '../config/database.js';

export async function getCardOpsCases(req, res) {
  try {
    // In real system, check for staff/admin role
    if (!req.currentUser || !['staff', 'admin'].includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Chỉ nhân viên ngân hàng mới được truy cập'
      });
    }

    const { page = 1, limit = 20, status, search } = req.query;
    const db = await getDb();

    let query = `
      SELECT coc.*, ca.card_product_name, ca.reference_id as app_reference_id, ca.branch_code, ca.desired_credit_limit, ca.application_details, ca.date_of_birth, ca.email, ca.monthly_income, ca.employment_info, ca.customer_note as note
      FROM card_ops_cases coc
      JOIN card_applications ca ON coc.application_id = ca.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND coc.status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (coc.customer_name LIKE ? OR coc.customer_phone LIKE ? OR coc.customer_cccd LIKE ? OR coc.id LIKE ? OR ca.reference_id LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ` ORDER BY 
      CASE coc.status 
        WHEN 'received' THEN 1 
        WHEN 'under_review' THEN 2 
        WHEN 'supplement_required' THEN 3 
        WHEN 'rejected' THEN 4 
        WHEN 'approved' THEN 5 
      END,
      coc.priority DESC, coc.created_at ASC`;

    // Get total count
    const countQuery = query.replace('SELECT coc.*, ca.card_product_name, ca.reference_id as app_reference_id, ca.branch_code, ca.desired_credit_limit, ca.application_details, ca.date_of_birth, ca.email, ca.monthly_income, ca.employment_info, ca.customer_note as note', 'SELECT COUNT(*) as count');
    const total = (await db.get(countQuery, ...params)).count;

    // Pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const cases = await db.all(query, ...params);

    // Get KPI stats
    const kpiStats = await db.all(`
      SELECT 
        status,
        COUNT(*) as count
      FROM card_ops_cases
      GROUP BY status
    `);

    const kpi = {
      received: 0,
      under_review: 0,
      supplement_required: 0,
      rejected: 0,
      approved: 0
    };
    kpiStats.forEach(s => {
      if (kpi.hasOwnProperty(s.status)) {
        kpi[s.status] = s.count;
      }
    });

    res.json({
      success: true,
      data: {
        cases,
        kpi,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get card ops cases error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getCardOpsCaseById(req, res) {
  try {
    if (!req.currentUser || !['staff', 'admin'].includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Chỉ nhân viên ngân hàng mới được truy cập'
      });
    }

    const { id } = req.params;
    const db = await getDb();

    const caseData = await db.get(`
      SELECT coc.*, ca.card_product_name, ca.reference_id as app_reference_id, ca.branch_code, ca.desired_credit_limit, ca.application_details, ca.date_of_birth, ca.email, ca.monthly_income, ca.employment_info, ca.customer_note as note
      FROM card_ops_cases coc
      JOIN card_applications ca ON coc.application_id = ca.id
      WHERE coc.id = ?
    `, id);

    if (!caseData) {
      return res.status(404).json({
        success: false,
        error: 'CASE_NOT_FOUND',
        message: 'Không tìm thấy hồ sơ'
      });
    }

    // Get logs
    const logs = await db.all(`
      SELECT * FROM card_ops_logs WHERE case_id = ? ORDER BY created_at DESC
    `, id);

    res.json({
      success: true,
      data: {
        case: caseData,
        logs
      }
    });
  } catch (error) {
    console.error('Get card ops case by id error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

function parseMissingDocs(value) {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value.filter(v => typeof v === 'string' && v.trim() !== '');
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter(v => typeof v === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function updateCardOpsCase(req, res) {
  try {
    if (!req.currentUser || !['staff', 'admin'].includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Chỉ nhân viên ngân hàng mới được truy cập'
      });
    }

    const { id } = req.params;
    const { status, note, priority, missing_docs, deadline } = req.body;
    const db = await getDb();

    const existingCase = await db.get('SELECT * FROM card_ops_cases WHERE id = ?', id);
    if (!existingCase) {
      return res.status(404).json({
        success: false,
        error: 'CASE_NOT_FOUND',
        message: 'Không tìm thấy hồ sơ'
      });
    }

    const oldStatus = existingCase.status;
    const newStatus = status || oldStatus;
    const newPriority = priority !== undefined ? priority : existingCase.priority;
    const now = new Date().toISOString();
    const isSupplement = newStatus === 'supplement_required';
    const missingDocsValue = isSupplement ? JSON.stringify(parseMissingDocs(missing_docs)) : null;
    const deadlineValue = isSupplement && typeof deadline === 'string' ? deadline.trim() : null;

    // Update case
    await db.run(`
      UPDATE card_ops_cases 
      SET status = ?, priority = ?, assigned_to = ?, updated_at = ?, missing_docs = ?, deadline = ?
      WHERE id = ?
    `, newStatus, newPriority, req.currentUser.id, now, missingDocsValue, deadlineValue, id);

    // If status changed, update application status too
    if (newStatus !== oldStatus) {
      let appStatus = newStatus;
      if (newStatus === 'approved') appStatus = 'approved';
      else if (newStatus === 'rejected') appStatus = 'rejected';
      else if (newStatus === 'supplement_required') appStatus = 'supplement_required';
      else if (newStatus === 'under_review') appStatus = 'under_review';
      else appStatus = 'submitted';

      await db.run('UPDATE card_applications SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?', appStatus, now, req.currentUser.id, existingCase.application_id);
    }

    // Ghi chú cho khách hàng lưu độc lập, kể cả khi không đổi trạng thái
    if (typeof note === 'string') {
      await db.run('UPDATE card_applications SET customer_note = ? WHERE id = ?', note, existingCase.application_id);
    }

    // Add log entry
    const logId = crypto.randomUUID();
    await db.run(`
      INSERT INTO card_ops_logs (id, case_id, action, old_status, new_status, note, operator, created_at)
      VALUES (?, ?, 'status_change', ?, ?, ?, ?, ?)
    `, logId, id, oldStatus, newStatus, note || '', req.currentUser.id, now);

    // Get updated case
    const updatedCase = await db.get(`
      SELECT coc.*, ca.card_product_name, ca.reference_id as app_reference_id, ca.branch_code, ca.desired_credit_limit, ca.application_details, ca.date_of_birth, ca.email, ca.monthly_income, ca.employment_info, ca.customer_note as note
      FROM card_ops_cases coc
      JOIN card_applications ca ON coc.application_id = ca.id
      WHERE coc.id = ?
    `, id);

    // Get all logs
    const logs = await db.all(`
      SELECT * FROM card_ops_logs WHERE case_id = ? ORDER BY created_at DESC
    `, id);

    res.json({
      success: true,
      message: 'Cập nhật hồ sơ thành công',
      data: {
        case: updatedCase,
        logs
      }
    });
  } catch (error) {
    console.error('Update card ops case error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function addCardOpsLog(req, res) {
  try {
    if (!req.currentUser || !['staff', 'admin'].includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Chỉ nhân viên ngân hàng mới được truy cập'
      });
    }

    const { id } = req.params;
    const { note } = req.body;
    const db = await getDb();

    const existingCase = await db.get('SELECT id FROM card_ops_cases WHERE id = ?', id);
    if (!existingCase) {
      return res.status(404).json({
        success: false,
        error: 'CASE_NOT_FOUND',
        message: 'Không tìm thấy hồ sơ'
      });
    }

    const logId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.run(`
      INSERT INTO card_ops_logs (id, case_id, action, note, operator, created_at)
      VALUES (?, ?, 'note', ?, ?, ?)
    `, logId, id, note, req.currentUser.id, now);

    const logs = await db.all(`
      SELECT * FROM card_ops_logs WHERE case_id = ? ORDER BY created_at DESC
    `, id);

    res.json({
      success: true,
      message: 'Đã thêm ghi chú',
      data: { logs }
    });
  } catch (error) {
    console.error('Add card ops log error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getCardOpsStats(req, res) {
  try {
    if (!req.currentUser || !['staff', 'admin'].includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Chỉ nhân viên ngân hàng mới được truy cập'
      });
    }

    const db = await getDb();

    // Total cases by status
    const statusRows = await db.all(`
      SELECT status, COUNT(*) as count
      FROM card_ops_cases
      GROUP BY status
    `);
    const statusStats = {};
    statusRows.forEach(row => {
      statusStats[row.status] = row.count;
    });

    // Cases by product
    const productStats = await db.all(`
      SELECT ca.card_product_name, COUNT(*) as count
      FROM card_ops_cases coc
      JOIN card_applications ca ON coc.application_id = ca.id
      GROUP BY ca.card_product_name
      ORDER BY count DESC
    `);

    // Cases by day (last 7 days)
    const dailyStats = await db.all(`
      SELECT date(created_at) as day, COUNT(*) as count
      FROM card_ops_cases
      WHERE created_at >= date('now', '-7 days')
      GROUP BY date(created_at)
      ORDER BY day
    `);

    // Average processing time by status
    const processingTime = await db.all(`
      SELECT 
        status,
        AVG(julianday(updated_at) - julianday(created_at)) * 24 * 60 as avg_minutes
      FROM card_ops_cases
      WHERE status IN ('approved', 'rejected')
      GROUP BY status
    `);

    res.json({
      success: true,
      data: {
        statusStats,
        productStats,
        dailyStats,
        processingTime
      }
    });
  } catch (error) {
    console.error('Get card ops stats error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}