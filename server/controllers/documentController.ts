import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { IDocument, DocumentCategory, UserRole } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements } from '../utils/planEntitlements.ts';

export const documentController = {
  // Get all documents for mandal with optional category filter
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const category = req.query.category as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const allDocs = await db.documents.findByMandal(mandalId);
      let docs = [...allDocs];
      if (category && category !== 'All') {
        docs = docs.filter((d) => d.category === category);
      }

      docs.sort((a, b) => new Date(b.createdAt || b.uploadedAt).getTime() - new Date(a.createdAt || a.uploadedAt).getTime());

      const categories = Object.values(DocumentCategory);
      const categoryCounts: { [key: string]: number } = {};
      categories.forEach((cat) => {
        categoryCounts[cat] = allDocs.filter((d) => d.category === cat).length;
      });

      res.json({
        success: true,
        count: docs.length,
        documents: docs,
        categoryCounts,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Upload or record a document
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { title, category, fileUrl, fileSize, fileType, notes } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (!title || !title.trim()) {
        res.status(400).json({ success: false, message: 'Document title is required.' });
        return;
      }

      const [mandal, existingDocs] = await Promise.all([
        db.mandals.findById(mandalId),
        db.documents.findByMandal(mandalId),
      ]);
      const entitlements = getPlanEntitlements(mandal?.billing?.currentPlanId);
      if (entitlements.maxDocuments !== null && existingDocs.length >= entitlements.maxDocuments) {
        res.status(403).json({
          success: false,
          code: 'PLAN_LIMIT_REACHED',
          message: `Document Vault limit reached (${existingDocs.length}/${entitlements.maxDocuments} files on ${entitlements.planId} plan). Upgrade to STARTER (25 files) or GROWTH (Unlimited) to store more records.`,
        });
        return;
      }

      const now = new Date().toISOString();
      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newDoc: IDocument = {
        id: docId,
        mandalId,
        title: title.trim(),
        category: (category as DocumentCategory) || DocumentCategory.MANDAL_DOCS,
        fileUrl: fileUrl && String(fileUrl).trim() ? String(fileUrl).trim() : `#doc-${docId}`,
        fileSize: Number(fileSize) || 1200000,
        fileType: fileType || 'application/pdf',
        notes,
        uploadedBy: req.user?.id || 'admin',
        uploadedByName: req.user?.fullName || 'Administrator',
        uploadedAt: now,
        createdAt: now,
      };

      await db.documents.create(newDoc);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'UPLOAD_DOCUMENT',
          entity: 'Document',
          entityId: newDoc.id,
          details: `Uploaded document "${newDoc.title}" under folder "${newDoc.category}".`,
        });
      }

      res.status(201).json({
        success: true,
        message: 'Document saved successfully.',
        document: newDoc,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Delete document
  delete: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.documents.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Document not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to delete document outside your Mandal.' });
        return;
      }

      await db.documents.delete(id);

      if (req.user) {
        await logAudit({
          mandalId: existing.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'DELETE_DOCUMENT',
          entity: 'Document',
          entityId: id,
          details: `Deleted document "${existing.title}".`,
        });
      }

      res.json({ success: true, message: 'Document deleted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
