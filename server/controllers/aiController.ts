import { Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { TransactionType, TransactionStatus, PendingStatus } from '../types/index.ts';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (process.env.GEMINI_API_KEY) {
    if (!aiClient) {
      aiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return aiClient;
  }
  return null;
}

export const aiController = {
  // AI Help Assistant endpoint
  ask: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { question } = req.body;

      if (!question || !question.trim()) {
        res.status(400).json({ success: false, message: 'Question prompt is required.' });
        return;
      }

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const [mandal, utsavs, allTxs, allPending, donors] = await Promise.all([
        db.mandals.findById(mandalId),
        db.utsavs.findByMandal(mandalId),
        db.transactions.findByMandal(mandalId),
        db.pendingVarganis.findByMandal(mandalId),
        db.donors.findByMandal(mandalId),
      ]);

      const txs = allTxs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const pendingItems = allPending.filter((p) => p.status === PendingStatus.PENDING);

      const totalCollection = txs.filter((t) => t.type === TransactionType.INCOME).reduce((s, t) => s + t.amount, 0);
      const totalExpense = txs.filter((t) => t.type === TransactionType.EXPENSE).reduce((s, t) => s + t.amount, 0);
      const balance = totalCollection - totalExpense;
      const totalPending = pendingItems.reduce((s, p) => s + p.expectedAmount, 0);

      const mandalContext = {
        mandalName: mandal?.name || 'Mandal Trust',
        mandalCode: mandal?.mandalCode,
        currentUtsavs: utsavs.map((u) => `${u.name} (${u.status}, Budget: ₹${u.budget})`).join(', '),
        totalCollectedRupees: totalCollection,
        totalExpenseRupees: totalExpense,
        currentBalanceRupees: balance,
        pendingVarganiCount: pendingItems.length,
        totalPendingRupees: totalPending,
        pendingDonors: pendingItems
          .map((p) => `${p.personName}: ₹${p.expectedAmount} (Due: ${p.dueDate || 'N/A'})`)
          .slice(0, 5)
          .join('; '),
        donorCount: donors.length,
        topDonors: donors.slice(0, 5).map((d) => `${d.fullName} (₹${d.totalDonation})`).join(', '),
      };

      const systemInstruction = `You are "Mandairy AI Assistant" (मंदायरी सहाय्यक), an intelligent financial and operational advisor for Ganesh Mandals, festival committees, and community trusts.
You have secure, authorized access to the active mandal's hisab records.

Active Mandal Data:
- Mandal: ${mandalContext.mandalName} (Code: ${mandalContext.mandalCode})
- Festivals/Utsavs: ${mandalContext.currentUtsavs}
- Total Collection: ₹${mandalContext.totalCollectedRupees.toLocaleString('en-IN')}
- Total Expenses: ₹${mandalContext.totalExpenseRupees.toLocaleString('en-IN')}
- In-Hand Net Balance: ₹${mandalContext.currentBalanceRupees.toLocaleString('en-IN')}
- Pending Vargani: ${mandalContext.pendingVarganiCount} pledges totaling ₹${mandalContext.totalPendingRupees.toLocaleString('en-IN')}
- Sample Pending List: ${mandalContext.pendingDonors || 'None'}
- Top Donors: ${mandalContext.topDonors || 'None'}

Instructions:
1. Answer clearly, respectfully, and concisely with Indian cultural reverence (e.g. greeting with 'Namaskar' or 'Ganpati Bappa Morya').
2. Support Marathi, Hindi, or English based on the user's question language.
3. If asked about how to do things in Mandairy (e.g., how to add income, print receipt, share WhatsApp, add expense, void entries, check reports), provide direct step-by-step guidance.
4. If asked about hisab numbers or pending vargani, quote the exact real numbers from the active mandal data above.
5. NEVER reveal data from other mandals.`;

      let answer = '';
      const ai = getAiClient();

      if (ai) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: question,
            config: {
              systemInstruction,
              maxOutputTokens: 600,
              temperature: 0.3,
            },
          });
          answer = response.text || '';
        } catch (apiErr) {
          console.warn('Gemini API call failed, using rule-based responder:', apiErr);
        }
      }

      if (!answer) {
        const q = question.toLowerCase();
        if (q.includes('collect') || q.includes('hisab') || q.includes('jama') || q.includes('किती जमा') || q.includes('collection')) {
          answer = `🙏 *Namaskar!* For **${mandalContext.mandalName}**:\n\n• **Total Collected:** ₹${totalCollection.toLocaleString('en-IN')}\n• **Total Spent:** ₹${totalExpense.toLocaleString('en-IN')}\n• **Current Balance in Hand:** ₹${balance.toLocaleString('en-IN')}\n• **Pending Pledges:** ₹${totalPending.toLocaleString('en-IN')} (${pendingItems.length} donors)\n\n_All hisab entries are verified in the ledger._`;
        } else if (q.includes('pending') || q.includes('vargani') || q.includes('बाकी')) {
          answer = `📋 *Pending Vargani Summary:*\nThere are **${pendingItems.length}** pending pledges totaling **₹${totalPending.toLocaleString('en-IN')}**.\n\n${pendingItems
            .map((p, idx) => `${idx + 1}. *${p.personName}* - ₹${p.expectedAmount.toLocaleString('en-IN')} (Due: ${p.dueDate || 'Soon'})`)
            .join('\n')}\n\nYou can click 'Entries' -> 'Pending' tab to record received amounts with instant receipt generation.`;
        } else if (q.includes('receipt') || q.includes('पावती') || q.includes('generate')) {
          answer = `🧾 *How to Generate a Receipt in Mandairy:*\n1. Click **+ Add Income** on your Dashboard.\n2. Enter the donor's name, mobile, donation amount, and head.\n3. Click **Save & Generate Receipt**.\n4. Mandairy generates a unique sequential receipt (e.g. MD-2026-0001) with Devanagari numbers in words.\n5. You can Print, Download PDF, or click **Share on WhatsApp** directly!`;
        } else if (q.includes('expense') || q.includes('खर्च')) {
          answer = `💸 *How to Record an Expense:*\n1. Click **- Add Expense** on your Dashboard or Entries page.\n2. Select category (e.g., Decoration, Sound, Prasad, Printing, Permission).\n3. Enter amount, payment mode, and vendor name.\n4. Attach a bill/receipt document if available.\n5. Click **Save Expense**. The cash balance adjusts immediately.`;
        } else {
          answer = `🙏 *Namaskar!* I am your Mandairy assistant. Currently for **${mandalContext.mandalName}**, your total collection is **₹${totalCollection.toLocaleString('en-IN')}**, total expenses are **₹${totalExpense.toLocaleString('en-IN')}**, and net cash in hand is **₹${balance.toLocaleString('en-IN')}**.\n\nAsk me anytime about hisab, pending vargani, receipt generation, or committee reports!`;
        }
      }

      res.json({
        success: true,
        answer,
        mandalContext,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
