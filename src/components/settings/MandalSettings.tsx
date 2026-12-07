import React, { useState } from 'react';
import { Building, Receipt, Save, Check, QrCode, Archive } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { UserRole } from '../../types.ts';
import { downloadAllMandalDataWorkbook } from '../../utils/exportDocuments.ts';

export const MandalSettings: React.FC = () => {
  const { mandal, refreshMandal, hasRole } = useAuth();

  const [name, setName] = useState(mandal?.name || '');
  const [registrationNumber, setRegistrationNumber] = useState(mandal?.registrationNumber || '');
  const [address, setAddress] = useState(mandal?.address || '');
  const [city, setCity] = useState(mandal?.city || '');
  const [pincode, setPincode] = useState(mandal?.pincode || '');
  const [contactNumber, setContactNumber] = useState(mandal?.contactNumber || '');
  const [upiId, setUpiId] = useState(mandal?.upiId || '');
  const [receiptPrefix, setReceiptPrefix] = useState(mandal?.receiptPrefix || 'MND-2026-');
  const [receiptFooter, setReceiptFooter] = useState(
    mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥'
  );
  const [authorizedSignatory, setAuthorizedSignatory] = useState(
    mandal?.authorizedSignatory || 'Treasurer / खजिनदार'
  );

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canExportAllData = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.VIEWER
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    setErrorMsg(null);

    try {
      await api.updateMandal({
        name,
        registrationNumber,
        address,
        city,
        pincode,
        contactNumber,
        upiId,
        receiptPrefix,
        receiptFooter,
        authorizedSignatory,
      });

      await refreshMandal();
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update mandal settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
          Mandal Configuration &amp; Receipt Settings (मंडळ व पावती सेटिंग्ज)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure legal entity details, official receipt print parameters &amp; UPI merchant keys.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Mandal Legal Entity Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Building className="h-4 w-4 text-[#10B981]" />
            <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">Mandal Identity &amp; Trust Info</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mandal Name / मंडळाचे अधिकृत नाव <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Govt. Registration No / नोंदणी क्र.
              </label>
              <input
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="MH-PUN-091/2012"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mandal Address / पत्ता
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City / शहर</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Helpline / Contact
              </label>
              <input
                type="tel"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Receipt & Digital Voucher Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Receipt className="h-4 w-4 text-[#10B981]" />
            <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">Official Receipt Design &amp; Parameters</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Receipt Number Prefix (पावती क्रमांक प्रीफिक्स)
              </label>
              <input
                type="text"
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
                placeholder="MND-2026-"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Authorized Signatory Label
              </label>
              <input
                type="text"
                value={authorizedSignatory}
                onChange={(e) => setAuthorizedSignatory(e.target.value)}
                placeholder="Treasurer / खजिनदार"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Receipt Footer Blessing / घोषवाक्य
            </label>
            <input
              type="text"
              value={receiptFooter}
              onChange={(e) => setReceiptFooter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            />
          </div>
        </div>

        {/* UPI Integration Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <QrCode className="h-4 w-4 text-[#10B981]" />
            <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">UPI Payment &amp; QR Settings</h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Official Mandal UPI VPA (उदा. mandal@upi / 98XXXXXXXX@ybl)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="navdurgamandal@sbi"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              This UPI ID is automatically embedded in all on-screen QR codes and printable receipt vouchers.
            </p>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#0D0E10] p-4 text-white">
          <div className="text-xs">
            {errorMsg ? (
              <span className="font-bold text-red-400">{errorMsg}</span>
            ) : savedSuccess ? (
              <span className="flex items-center gap-1.5 font-bold text-[#10B981]">
                <Check className="h-4 w-4" /> Settings updated successfully!
              </span>
            ) : (
              <span className="text-slate-400">Changes apply immediately across all printed receipts.</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'Saving...' : 'Save Mandal Settings'}</span>
          </button>
        </div>
      </form>

      {canExportAllData && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#0D0E10] text-[#D2F801]">
                <Archive className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                  Full Mandal Archive &amp; One-Click Data Backup
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Export every table of your Mandal ledger in one Excel workbook (.xls) for CA audits and offline records.
                </p>
              </div>
            </div>

            <button
              type="button"
              id="btn-settings-export-all"
              disabled={isExportingAll}
              onClick={async () => {
                setIsExportingAll(true);
                setBackupNotice(null);
                try {
                  const res = await api.exportAllMandalData();
                  const file = downloadAllMandalDataWorkbook(res.bundle);
                  setBackupNotice({
                    type: 'success',
                    text: `Full backup ready: ${file} (11 worksheets included).`,
                  });
                } catch (err: any) {
                  setBackupNotice({
                    type: 'error',
                    text: err?.message || 'Failed to download complete backup.',
                  });
                } finally {
                  setIsExportingAll(false);
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#0D0E10] bg-[#0D0E10] px-4 py-2.5 text-xs font-bold text-[#D2F801] hover:bg-black transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Archive className="h-4 w-4" />
              <span>{isExportingAll ? 'Building Backup...' : 'Download All Data (.xls)'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-600">
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">1. Summary</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">2. Receipts</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">3. Transactions</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">4. Donors &amp; Pledges</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">5. Utsavs</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">6. Members</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">7. Credits &amp; Orders</span>
            <span className="border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">8. Vault &amp; Audit Logs</span>
          </div>

          {backupNotice && (
            <div
              className={`border px-3.5 py-2.5 text-xs font-semibold ${
                backupNotice.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {backupNotice.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
