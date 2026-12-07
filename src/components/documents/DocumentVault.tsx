import React, { useState, useEffect } from 'react';
import {
  FolderLock,
  Upload,
  FileText,
  ExternalLink,
  Trash2,
  X,
  Receipt,
  ShieldCheck,
  ScrollText,
  ClipboardList,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { IDocument, DocumentCategory, UserRole } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';

interface DocumentVaultProps {
  onNavigateToTab?: (tab: NavTab) => void;
}

export const DocumentVault: React.FC<DocumentVaultProps> = ({ onNavigateToTab }) => {
  const { hasRole, mandal } = useAuth();
  const [documents, setDocuments] = useState<IDocument[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>(DocumentCategory.BILL);
  const [fileUrl, setFileUrl] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await api.getDocuments({
        category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
      });
      setDocuments(res.documents || []);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [selectedCategory]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !fileUrl.trim()) return;

    setIsSubmitting(true);
    setFeedback(null);
    try {
      await api.uploadDocument({
        title: title.trim(),
        category,
        fileUrl: fileUrl.trim(),
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        notes: notes.trim() || undefined,
      });

      setShowUploadModal(false);
      setTitle('');
      setFileUrl('');
      setTags('');
      setNotes('');
      setFeedback({ type: 'success', text: 'Document saved to Mandal Vault.' });
      await fetchDocuments();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to upload document' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await api.deleteDocument(id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Document removed from vault.' });
      await fetchDocuments();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete document' });
    }
  };

  const CATEGORY_META: Record<string, { label: string; Icon: React.FC<{ className?: string }> }> = {
    [DocumentCategory.BILLS]: { label: 'Bills & Invoices (खर्चाची बिले)', Icon: Receipt },
    [DocumentCategory.PERMISSIONS]: { label: 'Police & Govt Permissions (परवानग्या)', Icon: ShieldCheck },
    [DocumentCategory.REGISTRATION]: { label: 'Mandal Registration (नोंदणी कागदपत्रे)', Icon: ScrollText },
    [DocumentCategory.MEETING_MINUTES]: { label: 'Meeting Minutes (इतिवृत्त)', Icon: ClipboardList },
    [DocumentCategory.OTHER]: { label: 'General / इतर', Icon: FolderLock },
  };

  const entitlements = getPlanEntitlements(mandal);
  const vaultLimitReached =
    entitlements.maxDocuments !== null && documents.length >= entitlements.maxDocuments;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
            Mandal Document Vault (कागदपत्रे व बिले दालन)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Secure digital repository for police permissions, vendor bills, NOC certificates &amp; trust deeds.
          </p>
        </div>

        {hasRole(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER) && (
          vaultLimitReached && onNavigateToTab ? (
            <button
              type="button"
              onClick={() => onNavigateToTab('billing')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Vault Full ({documents.length}/{entitlements.maxDocuments}) · Upgrade</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Document / बिल</span>
            </button>
          )
        )}
      </div>

      {/* Vault Plan Storage Quota */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0D0E10]">
            {entitlements.planId} PLAN
          </span>
          <span className="text-slate-600">
            Vault Files Stored:{' '}
            <strong className="font-mono text-[#0D0E10] tabular-nums">
              {documents.length} / {entitlements.maxDocuments ?? 'Unlimited'}
            </strong>
          </span>
        </div>
        {entitlements.maxDocuments !== null && onNavigateToTab && (
          <button
            type="button"
            onClick={() => onNavigateToTab('billing')}
            className="inline-flex items-center gap-1 font-bold text-[#10B981] hover:underline cursor-pointer"
          >
            <span>Expand Vault Storage</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl px-4 py-3 text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('ALL')}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
            selectedCategory === 'ALL'
              ? 'bg-[#0D0E10] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Vault Files ({documents.length})
        </button>
        {Object.entries(CATEGORY_META).map(([catKey, meta]) => {
          const IconComp = meta.Icon;
          return (
            <button
              type="button"
              key={catKey}
              onClick={() => setSelectedCategory(catKey)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === catKey
                  ? 'bg-[#0D0E10] text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <IconComp className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Document Grid */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12">
          <MandairyLogoLoader size="md" label="Loading Document Vault..." />
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          No documents found in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-h-[60vh] overflow-y-auto pr-1">
          {documents.map((doc) => {
            const meta = CATEGORY_META[doc.category];
            const IconComp = meta?.Icon || FileText;
            return (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-[#0D0E10]">
                      <IconComp className="h-4 w-4" />
                    </div>
                    <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {doc.category}
                    </span>
                  </div>

                  <h4 className="mt-3 text-sm font-bold text-[#0D0E10] leading-tight">{doc.title}</h4>
                  {doc.notes && <p className="mt-1 text-xs text-slate-500">{doc.notes}</p>}

                  {doc.tags && doc.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {doc.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {new Date(doc.uploadedAt).toLocaleDateString('en-IN')}
                  </span>

                  <div className="flex items-center gap-2">
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 font-bold text-[#0D0E10] hover:text-[#10B981] transition-colors"
                    >
                      <span>Open File</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    {hasRole(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN) &&
                      (confirmDeleteId === doc.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(doc.id)}
                            className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-700 cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(doc.id)}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Delete Document"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">Upload Document or Bill</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Document Title / नाव <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Police Loudspeaker Permission 2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                >
                  <option value={DocumentCategory.BILL}>Bill &amp; Invoice (खर्चाची पावती)</option>
                  <option value={DocumentCategory.PERMISSION}>Police &amp; Municipal Permission</option>
                  <option value={DocumentCategory.REGISTRATION}>Mandal Registration Papers</option>
                  <option value={DocumentCategory.MEETING_MINUTES}>Meeting Minutes (इतिवृत्त)</option>
                  <option value={DocumentCategory.OTHER}>Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  File URL / Document Link <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://... file link or storage URI"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="police, permission, sound, 2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Valid from Sept 1st to 12th"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Uploading...' : 'Save to Vault'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
