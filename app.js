import { DEFAULT_INVOICE_PAYMENT, invoicePaymentDetails } from './core/invoice-payment.js';
import { BRAND, PROJECT_TYPES, COMMERCIAL_ROUTES, serviceCategories as starterCategories, services as starterServices, workflowTemplates, packageTemplates as starterPackages, onboardingByRole } from './data/seed.js';
import { firebaseConnectionStatus } from './services/firebase.js';
import { signInWithEmail, signInWithGoogle, registerWithEmail, resetPassword, signOutUser, watchAuth } from './services/auth.js';
import {
  getCurrentUserProfile, subscribeCurrentUserProfile, createPendingProfile, ensureGoogleProfile, subscribeOwnerWorkspace, subscribeToMyProjects, subscribeRoleWorkspace, subscribeCollection,
  getStudioSettings, saveStudioSettings, ensureWorkspaceSeed, createServiceCategory, updateServiceCategory, deleteServiceCategory, saveService, deleteService,
  savePackageTemplate, archivePackageTemplate, deletePackageTemplate, duplicatePackageTemplate, createClient, updateClient, archiveClient, deleteClient, createProject, updateProject, setProjectAssignments, archiveProject, deleteProject,
  createTask, updateTask, deleteTask, approveUser, updateAccountAccess, rejectUser, updateUserProfile, createWorkerInvite, linkClientUser, unlinkClientUser, ensureClientLinkForUser,
  createContract, updateContract, archiveContract, voidContract, deleteContract, createInvoice, updateInvoice, issueInvoice, voidInvoice, deleteDraftInvoice, createInvoiceRevision, submitPayment, verifyPayment, createExpense, updateExpense, recordExpense, voidExpense, deleteDraftExpense,
  createMoodboard, addMoodboardItem, updateMoodboard, updateMoodboardItem, deleteMoodboardItem, deleteMoodboard, createPreview, updatePreview, deletePreview, savePortfolioItem, markOnboardingComplete, recordProjectActivity, cleanupTestData, saveWorkflowTemplate, archiveWorkflowTemplate, deleteWorkflowTemplate, recordTermsAcceptance, submitPublicPackageRequest, getHandoverProject, syncProjectHandoverAsset, getReceiptBundle, recordReceiptSent,
} from './services/firestore.js';
import { mountTaskTrendsChart } from './dist/task-trends-chart.js';

const DRIVE_UPLOAD_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwxT3WzO0iWJb372LA2FDQjAHrfUqH90YFZ2m74zSkoFFQIovYUFClQ4TjQ6FkbMF2V/exec';

// Firebase Authentication active — displays sign-in page for locating and signing into accounts
const BYPASS_AUTH_FOR_UI_PREVIEW = false;
const MOCK_PREVIEW_AUTH_USER = {
  uid: 'preview-owner',
  email: 'wisdom@wiscode.studio',
  displayName: 'Wisdom',
  isAnonymous: false,
};
const MOCK_PREVIEW_PROFILE = {
  id: 'preview-owner',
  displayName: 'Wisdom',
  email: 'wisdom@wiscode.studio',
  role: 'owner',
  roles: ['owner'],
  defaultWorkspace: 'owner',
  status: 'active',
  title: 'Creative Director',
  company: 'Wiscode Studio',
  phone: '+234 808 157 1801',
  profilePhotoUrl: '',
  onboardingComplete: true,
  onboardingEligible: false,
};
const MOCK_PREVIEW_SETTINGS = {
  id: 'studio',
  brandName: 'Wiscode Studio',
  registeredCompanyName: 'Wiscode Innovations Limited',
  registrationNumber: 'RC-7124890',
  currency: 'NGN',
  brandFont: 'Space Grotesk',
  defaultDepositRate: 0.5,
  requireFullPaymentToRelease: true,
};
function getHandoverParam() {
  try {
    if (typeof URLSearchParams === 'undefined' || !location?.search) return '';
    return String(new URLSearchParams(location.search).get('handover') || '').trim();
  } catch {
    return '';
  }
}
function isCompletedProject(p) {
  if (!p) return false;
  return ['completed', 'closed'].includes(String(p.status || '').toLowerCase()) || Number(p.progress || 0) >= 100;
}
function handoverUrlFor(projectId) {
  const origin = typeof location !== 'undefined' && location.origin ? location.origin : '';
  const pathname = typeof location !== 'undefined' && location.pathname ? location.pathname : '/';
  return `${origin}${pathname}?handover=${encodeURIComponent(projectId)}`;
}
function getReceiptParam() {
  try {
    if (typeof URLSearchParams === 'undefined' || typeof location === 'undefined') return '';
    return new URLSearchParams(location.search || '').get('receipt') || '';
  } catch {
    return '';
  }
}
function receiptUrlFor(invoiceId) {
  const origin = typeof location !== 'undefined' && location.origin ? location.origin : '';
  const pathname = typeof location !== 'undefined' && location.pathname ? location.pathname : '/';
  return `${origin}${pathname}?receipt=${encodeURIComponent(invoiceId)}`;
}
function createMockPreviewWorkspace() {
  const now = new Date();
  const isoOffsetDays = (days) => new Date(now.getTime() + days * 86400000).toLocaleDateString('en-CA');
  const isoMonthsAgo = (months, day = 14) => new Date(now.getFullYear(), now.getMonth() - months, day).toLocaleDateString('en-CA');
  const today = isoOffsetDays(0);
  const nextWeek = isoOffsetDays(7);
  const inTwoWeeks = isoOffsetDays(14);
  const lastWeek = isoOffsetDays(-5);
  return {
    ...emptyWorkspace(),
    users: [
      MOCK_PREVIEW_PROFILE,
      { id: 'worker-ada', displayName: 'Adaeze Okafor', email: 'adaeze@wiscode.studio', role: 'lead_designer', roles: ['lead_designer'], status: 'active', title: 'Brand & Identity Lead' },
      { id: 'worker-tunde', displayName: 'Tunde Adeyemi', email: 'tunde@wiscode.studio', role: 'project_manager', roles: ['project_manager', 'designer'], status: 'active', title: 'Production Manager' },
      { id: 'pending-zainab', displayName: 'Zainab Bello', email: 'zainab@wiscode.studio', role: 'pending', roles: [], requestedRole: 'worker', status: 'pending', title: 'Motion Designer' },
    ],
    clients: [
      { id: 'cli-kora', name: 'Kora Botanics', email: 'hello@korabotanics.co', company: 'Kora Botanics Ltd', phone: '+234 803 412 9001', status: 'active', archived: false },
      { id: 'cli-velo', name: 'Velo Mobility', email: 'brand@velomobility.io', company: 'Velo Urban Transit', phone: '+234 809 221 4408', status: 'active', archived: false },
      { id: 'cli-luma', name: 'Luma Hospitality', email: 'ops@lumahotels.com', company: 'Luma Suites Group', phone: '+234 812 550 1190', status: 'active', archived: false },
    ],
    projects: [
      {
        id: 'proj-kora',
        name: 'Kora Botanics Rebrand & Packaging',
        clientId: 'cli-kora',
        clientName: 'Kora Botanics',
        type: 'brand-identity',
        commercialRoute: 'milestone',
        contractValue: 2400000,
        currency: 'NGN',
        status: 'active',
        deadline: nextWeek,
        progress: 67,
        archived: false,
        accessUserIds: ['preview-owner', 'worker-ada', 'worker-tunde'],
        managementUserIds: ['preview-owner', 'worker-tunde'],
        workerIds: ['worker-ada', 'worker-tunde'],
        finalAssetsUrl: 'https://drive.google.com/drive/folders/1WiscodeKoraFinalAssetsMaster',
        handoverMessage: 'Thank you for trusting Wiscode Studio with the Kora Botanics transformation. Your complete unwatermarked packaging dielines, typography systems, and print-ready masters are ready below.',
        internalNotes: 'Client approved packaging dielines for 3 SKUs. Final typography kerning review scheduled for Thursday.',
      },
      {
        id: 'proj-velo',
        name: 'Velo Launch Campaign & Web Experience',
        clientId: 'cli-velo',
        clientName: 'Velo Mobility',
        type: 'web-product',
        commercialRoute: 'fixed',
        contractValue: 3800000,
        currency: 'NGN',
        status: 'active',
        deadline: inTwoWeeks,
        progress: 50,
        archived: false,
        accessUserIds: ['preview-owner', 'worker-ada'],
        managementUserIds: ['preview-owner'],
        workerIds: ['worker-ada'],
        finalAssetsUrl: 'https://firebasestorage.googleapis.com/v0/b/studiodesk-20dc6.firebasestorage.app/o/handovers%2Fvelo-launch-masters.zip?alt=media',
        internalNotes: 'Hero motion direction signed off. Awaiting updated fleet photography from client team.',
      },
      {
        id: 'proj-luma',
        name: 'Luma Suites Digital Identity',
        clientId: 'cli-luma',
        clientName: 'Luma Hospitality',
        type: 'brand-identity',
        commercialRoute: 'milestone',
        contractValue: 1650000,
        currency: 'NGN',
        status: 'active',
        deadline: inTwoWeeks,
        progress: 25,
        archived: false,
        accessUserIds: ['preview-owner', 'worker-tunde'],
        managementUserIds: ['preview-owner'],
        workerIds: ['worker-tunde'],
        internalNotes: 'Discovery workshop complete; moodboard presentation ready for internal review.',
      },
      {
        id: 'proj-aura',
        name: 'Aura Skincare Brand Architecture',
        clientId: 'cli-kora',
        clientName: 'Kora Botanics',
        type: 'brand-identity',
        commercialRoute: 'milestone',
        contractValue: 2950000,
        currency: 'NGN',
        status: 'completed',
        deadline: isoMonthsAgo(1, 20),
        progress: 100,
        archived: false,
        assetFormat: 'SVG · PDF/X-4 · Figma · 4K PNG Masters',
        finalAssetsUrl: 'https://drive.google.com/drive/folders/1WiscodeAuraFinalAssetsMaster',
        handoverMessage: 'It has been a privilege crafting the Aura Skincare Brand Architecture with your team. Every unwatermarked vector master, print specification, and brand guideline book is packaged and ready for your launch.',
        accessUserIds: ['preview-owner', 'worker-ada'],
        managementUserIds: ['preview-owner'],
        workerIds: ['worker-ada'],
        internalNotes: 'Final QA cleared and full invoice settled. Ready for client handover.',
      },
      {
        id: 'proj-solis',
        name: 'Solis Urban Mobility Identity & Deck',
        clientId: 'cli-velo',
        clientName: 'Velo Mobility',
        type: 'brand-identity',
        commercialRoute: 'fixed',
        contractValue: 2150000,
        currency: 'NGN',
        status: 'completed',
        deadline: isoMonthsAgo(2, 18),
        progress: 100,
        archived: false,
        assetFormat: 'Keynote · Figma · Vector Brand Kit',
        finalAssetsUrl: 'https://firebasestorage.googleapis.com/v0/b/studiodesk-20dc6.firebasestorage.app/o/handovers%2Fsolis-final-master-pack.zip?alt=media',
        handoverMessage: 'Thank you for partnering with Wiscode Studio on the Solis Urban Mobility Identity & Deck. Your complete unwatermarked investor deck and vector identity vault are unlocked below.',
        accessUserIds: ['preview-owner', 'worker-tunde'],
        managementUserIds: ['preview-owner', 'worker-tunde'],
        workerIds: ['worker-tunde'],
        internalNotes: 'Delivered to executive team; zero revisions pending.',
      },
    ],
    tasks: [
      // Month -5
      { id: 'task-m5-1', projectId: 'proj-solis', title: 'Discovery research & competitor audit', status: 'approved', deadline: isoMonthsAgo(5, 10), completedAt: isoMonthsAgo(5, 11), assigneeIds: ['worker-ada'], sortOrder: 1, archived: false },
      { id: 'task-m5-2', projectId: 'proj-solis', title: 'Visual territories & moodboard sprint', status: 'done', deadline: isoMonthsAgo(5, 18), completedAt: isoMonthsAgo(5, 19), assigneeIds: ['worker-tunde'], sortOrder: 2, archived: false },
      { id: 'task-m5-3', projectId: 'proj-solis', title: 'Executive stakeholder workshop', status: 'approved', deadline: isoMonthsAgo(5, 24), completedAt: isoMonthsAgo(5, 24), assigneeIds: ['preview-owner'], sortOrder: 3, archived: false },
      // Month -4
      { id: 'task-m4-1', projectId: 'proj-solis', title: 'Primary wordmark & geometric emblem', status: 'approved', deadline: isoMonthsAgo(4, 8), completedAt: isoMonthsAgo(4, 9), assigneeIds: ['worker-ada'], sortOrder: 4, archived: false },
      { id: 'task-m4-2', projectId: 'proj-solis', title: 'Color tokens & high-contrast guidelines', status: 'done', deadline: isoMonthsAgo(4, 15), completedAt: isoMonthsAgo(4, 15), assigneeIds: ['worker-ada'], sortOrder: 5, archived: false },
      { id: 'task-m4-3', projectId: 'proj-aura', title: 'Botanical packaging structural brief', status: 'approved', deadline: isoMonthsAgo(4, 21), completedAt: isoMonthsAgo(4, 22), assigneeIds: ['worker-tunde'], sortOrder: 1, archived: false },
      { id: 'task-m4-4', projectId: 'proj-aura', title: 'Material & paper stock sourcing', status: 'done', deadline: isoMonthsAgo(4, 26), completedAt: isoMonthsAgo(4, 26), assigneeIds: ['worker-tunde'], sortOrder: 2, archived: false },
      // Month -3
      { id: 'task-m3-1', projectId: 'proj-solis', title: 'Series A investor pitch deck design', status: 'approved', deadline: isoMonthsAgo(3, 6), completedAt: isoMonthsAgo(3, 7), assigneeIds: ['worker-ada'], sortOrder: 6, archived: false },
      { id: 'task-m3-2', projectId: 'proj-solis', title: 'Iconography & fleet livery templates', status: 'done', deadline: isoMonthsAgo(3, 14), completedAt: isoMonthsAgo(3, 15), assigneeIds: ['worker-tunde'], sortOrder: 7, archived: false },
      { id: 'task-m3-3', projectId: 'proj-aura', title: 'Typography pairing & grid architecture', status: 'approved', deadline: isoMonthsAgo(3, 18), completedAt: isoMonthsAgo(3, 19), assigneeIds: ['worker-ada'], sortOrder: 3, archived: false },
      { id: 'task-m3-4', projectId: 'proj-aura', title: '3D bottle silhouette renders', status: 'done', deadline: isoMonthsAgo(3, 25), completedAt: isoMonthsAgo(3, 25), assigneeIds: ['worker-ada'], sortOrder: 4, archived: false },
      { id: 'task-m3-5', projectId: 'proj-kora', title: 'Kickoff strategy & brand positioning', status: 'approved', deadline: isoMonthsAgo(3, 27), completedAt: isoMonthsAgo(3, 27), assigneeIds: ['preview-owner'], sortOrder: 1, archived: false },
      // Month -2
      { id: 'task-m2-1', projectId: 'proj-solis', title: 'Final QA & unwatermarked master export', status: 'approved', deadline: isoMonthsAgo(2, 12), completedAt: isoMonthsAgo(2, 14), assigneeIds: ['worker-tunde'], sortOrder: 8, archived: false },
      { id: 'task-m2-2', projectId: 'proj-aura', title: 'SKU label layout & regulatory copy', status: 'done', deadline: isoMonthsAgo(2, 16), completedAt: isoMonthsAgo(2, 17), assigneeIds: ['worker-ada'], sortOrder: 5, archived: false },
      { id: 'task-m2-3', projectId: 'proj-aura', title: 'Foil stamping & emboss press proofs', status: 'approved', deadline: isoMonthsAgo(2, 22), completedAt: isoMonthsAgo(2, 22), assigneeIds: ['worker-tunde'], sortOrder: 6, archived: false },
      { id: 'task-m2-4', projectId: 'proj-kora', title: 'Identity concept exploration round 1', status: 'done', deadline: isoMonthsAgo(2, 25), completedAt: isoMonthsAgo(2, 26), assigneeIds: ['worker-ada'], sortOrder: 2, archived: false },
      // Month -1
      { id: 'task-m1-1', projectId: 'proj-aura', title: 'Master brand book final compilation', status: 'approved', deadline: isoMonthsAgo(1, 5), completedAt: isoMonthsAgo(1, 6), assigneeIds: ['worker-ada'], sortOrder: 7, archived: false },
      { id: 'task-m1-2', projectId: 'proj-aura', title: 'Client vault asset packaging & QA', status: 'approved', deadline: isoMonthsAgo(1, 12), completedAt: isoMonthsAgo(1, 13), assigneeIds: ['worker-tunde'], sortOrder: 8, archived: false },
      { id: 'task-m1-3', projectId: 'proj-kora', title: 'Brand book typography & color specs', status: 'approved', deadline: isoMonthsAgo(1, 18), completedAt: isoMonthsAgo(1, 18), assigneeIds: ['worker-ada'], sortOrder: 3, archived: false },
      { id: 'task-m1-4', projectId: 'proj-kora', title: 'Print vendor pre-press proof check', status: 'done', deadline: isoMonthsAgo(1, 22), completedAt: isoMonthsAgo(1, 23), assigneeIds: ['worker-tunde'], sortOrder: 4, archived: false },
      { id: 'task-m1-5', projectId: 'proj-velo', title: 'Interactive landing page wireframes', status: 'approved', deadline: isoMonthsAgo(1, 24), completedAt: isoMonthsAgo(1, 25), assigneeIds: ['worker-ada'], sortOrder: 1, archived: false },
      { id: 'task-m1-6', projectId: 'proj-velo', title: 'Design system component library', status: 'done', deadline: isoMonthsAgo(1, 27), completedAt: isoMonthsAgo(1, 27), assigneeIds: ['worker-ada'], sortOrder: 2, archived: false },
      // Current month
      { id: 'task-1', projectId: 'proj-kora', title: 'Packaging dieline final sign-off', status: 'in-progress', deadline: today, assigneeIds: ['worker-ada'], sortOrder: 5, archived: false },
      { id: 'task-2', projectId: 'proj-kora', title: 'Retail display mockup suite', status: 'done', deadline: lastWeek, completedAt: lastWeek, assigneeIds: ['worker-ada'], sortOrder: 6, archived: false },
      { id: 'task-3', projectId: 'proj-velo', title: 'Hero 3D product motion sequence', status: 'approved', deadline: lastWeek, completedAt: lastWeek, assigneeIds: ['worker-ada'], sortOrder: 3, archived: false },
      { id: 'task-4', projectId: 'proj-velo', title: 'Web responsive QA & accessibility pass', status: 'done', deadline: lastWeek, completedAt: lastWeek, assigneeIds: ['worker-tunde'], sortOrder: 4, archived: false },
      { id: 'task-5', projectId: 'proj-velo', title: 'Launch campaign social motion kit', status: 'in-progress', deadline: today, assigneeIds: ['worker-ada'], sortOrder: 5, archived: false },
      { id: 'task-6', projectId: 'proj-luma', title: 'Visual direction moodboard curation', status: 'in-progress', deadline: nextWeek, assigneeIds: ['worker-tunde'], sortOrder: 1, archived: false },
      { id: 'task-7', projectId: 'proj-luma', title: 'Hospitality monogram concepts', status: 'done', deadline: lastWeek, completedAt: lastWeek, assigneeIds: ['worker-ada'], sortOrder: 2, archived: false },
      { id: 'task-8', projectId: 'proj-kora', title: 'Packaging foil color calibration', status: 'approved', deadline: lastWeek, completedAt: lastWeek, assigneeIds: ['worker-tunde'], sortOrder: 7, archived: false },
    ],
    invoices: [
      {
        id: 'inv-1', invoiceNo: 'WSC-2026-104218', projectId: 'proj-kora', clientId: 'cli-kora', clientName: 'Kora Botanics', milestoneLabel: '50% Project Deposit',
        lineItems: [
          { description: 'Brand Strategy & Positioning Workshop', qty: 1, unitPrice: 350000, total: 350000 },
          { description: 'Primary Wordmark & Botanical Monogram Suite', qty: 1, unitPrice: 450000, total: 450000 },
          { description: 'Packaging Dieline Architecture (3 SKUs)', qty: 3, unitPrice: 120000, total: 360000 },
          { description: 'Foil & Emboss Pre-Press Print Calibration', qty: 1, unitPrice: 40000, total: 40000 },
        ],
        subtotal: 1200000, discount: 0, taxRate: 0, taxAmount: 0,
        amount: 1200000, paidAmount: 1200000, balance: 0, currency: 'NGN', status: 'paid', dueDate: lastWeek, issuedAt: lastWeek, clientVisible: true,
      },
      {
        id: 'inv-2', invoiceNo: 'WSC-2026-104295', projectId: 'proj-velo', clientId: 'cli-velo', clientName: 'Velo Mobility', milestoneLabel: 'Milestone 2 — UI & Motion Build',
        lineItems: [
          { description: 'Responsive Product Launch Web Experience (8 Pages)', qty: 1, unitPrice: 1100000, total: 1100000 },
          { description: '3D Hero Vehicle Motion Sequence (4K Master)', qty: 1, unitPrice: 550000, total: 550000 },
          { description: 'Social Launch Motion Templates', qty: 5, unitPrice: 50000, total: 250000 },
        ],
        subtotal: 1900000, discount: 0, taxRate: 0, taxAmount: 0,
        amount: 1900000, paidAmount: 950000, balance: 950000, currency: 'NGN', status: 'partially_paid', dueDate: lastWeek, issuedAt: lastWeek, clientVisible: true,
      },
      {
        id: 'inv-3', invoiceNo: 'WSC-2026-104312', projectId: 'proj-luma', clientId: 'cli-luma', clientName: 'Luma Hospitality', milestoneLabel: 'Discovery & Identity Deposit',
        lineItems: [
          { description: 'Hospitality Brand Audit & Visual Territory Board', qty: 1, unitPrice: 325000, total: 325000 },
          { description: 'Boutique Monogram & Wayfinding Concept Set', qty: 1, unitPrice: 500000, total: 500000 },
        ],
        subtotal: 825000, discount: 0, taxRate: 0, taxAmount: 0,
        amount: 825000, paidAmount: 0, balance: 825000, currency: 'NGN', status: 'sent', dueDate: nextWeek, issuedAt: today, clientVisible: true,
      },
      {
        id: 'inv-4', invoiceNo: 'WSC-2026-104340', projectId: 'proj-kora', clientId: 'cli-kora', clientName: 'Kora Botanics', milestoneLabel: 'Final Balance on Delivery',
        lineItems: [
          { description: 'Master Brand Guidelines Book (Print & Digital PDF)', qty: 1, unitPrice: 550000, total: 550000 },
          { description: 'Retail Display & Countertop Mockup Kit', qty: 2, unitPrice: 225000, total: 450000 },
          { description: 'Final Unwatermarked Master File Packaging', qty: 1, unitPrice: 200000, total: 200000 },
        ],
        subtotal: 1200000, discount: 0, taxRate: 0, taxAmount: 0,
        amount: 1200000, paidAmount: 0, balance: 1200000, currency: 'NGN', status: 'draft', dueDate: inTwoWeeks, clientVisible: false,
      },
    ],
    payments: [
      { id: 'pay-1', invoiceId: 'inv-1', projectId: 'proj-kora', clientId: 'cli-kora', amount: 1200000, currency: 'NGN', method: 'bank_transfer', reference: 'MP-9928410', status: 'verified', verifiedAt: lastWeek, createdAt: lastWeek },
      { id: 'pay-2', invoiceId: 'inv-2', projectId: 'proj-velo', clientId: 'cli-velo', amount: 950000, currency: 'NGN', method: 'bank_transfer', reference: 'MP-9930114', status: 'verified', verifiedAt: lastWeek, createdAt: lastWeek },
      { id: 'pay-3', invoiceId: 'inv-2', projectId: 'proj-velo', clientId: 'cli-velo', amount: 450000, currency: 'NGN', method: 'bank_transfer', reference: 'MP-9941208', status: 'pending_verification', createdAt: today },
    ],
    expenses: [
      { id: 'exp-1', projectId: 'proj-kora', item: 'Custom packaging print prototypes', vendor: 'Lagos Craft Press', amount: 185000, currency: 'NGN', date: lastWeek, method: 'bank_transfer', reference: 'EXP-412', status: 'recorded' },
      { id: 'exp-2', projectId: 'proj-velo', item: 'Commercial font family license', vendor: 'Foundry Type Co.', amount: 140000, currency: 'NGN', date: today, method: 'card', reference: 'EXP-419', status: 'draft' },
    ],
    contracts: [
      { id: 'con-1', projectId: 'proj-kora', title: 'Kora Botanics Brand & Packaging Agreement', status: 'signed', value: 2400000, currency: 'NGN', milestones: [{ label: 'Deposit', amount: 1200000 }, { label: 'Final Delivery', amount: 1200000 }], archived: false, clientVisible: true },
      { id: 'con-2', projectId: 'proj-velo', title: 'Velo Launch Creative Retainer', status: 'accepted', value: 3800000, currency: 'NGN', milestones: [{ label: 'Kickoff', amount: 1900000 }, { label: 'Launch', amount: 1900000 }], archived: false, clientVisible: true },
    ],
    moodboards: [
      { id: 'mb-1', projectId: 'proj-kora', title: 'Botanical Tactile Direction', description: 'Warm paper stocks, embossed typography and clean apothecary layouts.', status: 'active', clientVisible: true },
    ],
    moodboardItems: [],
    services: starterServices,
    categories: starterCategories,
    packages: starterPackages,
    standards: Object.values(workflowTemplates),
  };
}
const emptyWorkspace=()=>({projects:[],clients:[],tasks:[],users:[],invoices:[],payments:[],expenses:[],services:[],categories:[],packages:[],contracts:[],moodboards:[],moodboardItems:[],standards:[],portfolio:[],reviews:[],previews:[],packageRequests:[],notifications:[]});
const state={
  route:location.hash.replace('#/','')||(BYPASS_AUTH_FOR_UI_PREVIEW?'dashboard':'login'), authUser:BYPASS_AUTH_FOR_UI_PREVIEW?MOCK_PREVIEW_AUTH_USER:null, profile:BYPASS_AUTH_FOR_UI_PREVIEW?MOCK_PREVIEW_PROFILE:null, authReady:BYPASS_AUTH_FOR_UI_PREVIEW,
  handoverProjectId:getHandoverParam(), handoverProjectData:null, handoverLoading:false,
  receiptInvoiceId:getReceiptParam(), receiptBundleData:null, receiptLoading:false,
  driveUpload:{projectId:'',clientId:'',uploading:false,fileName:'',statusText:'',error:'',lastUrl:''},
  connection:{ready:BYPASS_AUTH_FOR_UI_PREVIEW,label:BYPASS_AUTH_FOR_UI_PREVIEW?'UI Preview Mode':'Connecting…'}, profileLoadError:null, workspace:emptyWorkspace(),
  settings:BYPASS_AUTH_FOR_UI_PREVIEW?MOCK_PREVIEW_SETTINGS:null, publicServices:[], previewRole:null, workspaceRole:sessionStorage.getItem('studiodeskWorkspaceRole')||null, profileMenu:false, moreMenu:false, modal:'', activeProjectId:null, activeProjectTab:'overview', noteDrafts:{}, toast:null, workspaceUnsub:null, profileUnsub:null,
  signupMode:false, loginMessage:'', loginEmail:'', serviceFilter:'all', servicesTab:'services', packageDraft:null, showArchivedProjects:false, showArchivedClients:false, showArchivedTasks:false, showArchivedPackages:false, showArchivedContracts:false, tourStep:0, financePeriod:'month', theme:localStorage.getItem('studiodeskTheme')||'dark',
};
const app=document.getElementById('app');
const $=(s,r=document)=>r.querySelector(s); const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=(v='')=>String(v).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,c='NGN')=>new Intl.NumberFormat(c==='NGN'?'en-NG':'en-US',{style:'currency',currency:c,maximumFractionDigits:c==='NGN'?0:2}).format(Number(n||0));
const dateLabel=v=>{if(!v)return'—';const d=v?.toDate?.()||new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'});};
const nowGreeting=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening';};
async function compressProfileImage(file){if(!file)return'';if(!file.type?.startsWith('image/'))throw new Error('Choose an image file.');if(file.size>12*1024*1024)throw new Error('Profile image is too large. Choose one under 12 MB.');const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=data;});const max=320,scale=Math.min(1,max/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(img,0,0,w,h);return canvas.toDataURL('image/jpeg',.82);}
const docBrand=()=>state.settings?.brandName||'Wiscode Studio';
const safeFile=v=>String(v||'document').replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'');
const pdfAscii=v=>String(v??'').replace(/₦/g,'NGN ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\x20-\x7E\n]/g,' ');
function htmlToText(html=''){const holder=document.createElement('div');holder.innerHTML=String(html).replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/\s*(p|div|tr|h[1-6]|li|table|section|article)\s*>/gi,'\n').replace(/<\/\s*t[dh]\s*>/gi,' | ');return pdfAscii(holder.textContent||'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();}
function wrapPdfLine(line,max=82){const words=String(line||'').trim().split(/\s+/).filter(Boolean),out=[];let cur='';for(const w of words){if((cur+' '+w).trim().length>max){if(cur)out.push(cur);cur=w}else cur=(cur+' '+w).trim()}if(cur)out.push(cur);return out.length?out:[''];}
function pdfEscape(v){return pdfAscii(v).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');}
function parseDocumentSections(body=''){
  const host=document.createElement('div');
  host.innerHTML=String(body||'');
  const sections=[];

  const addElement=(el)=>{
    if(!el)return;

    if(el.classList?.contains('box')){
      const rows=[];
      el.innerHTML.split(/<br\s*\/?\s*>/i).forEach(part=>{
        const h=document.createElement('div');
        h.innerHTML=part;
        const value=(h.textContent||'').trim();
        if(!value)return;
        const m=value.match(/^([^:]{1,45}):\s*(.*)$/);
        rows.push(m
          ? {label:m[1].trim(),value:m[2].trim()}
          : {label:'',value}
        );
      });
      if(rows.length)sections.push({type:'kv',rows});
      return;
    }

    if(el.tagName==='TABLE'){
      const rows=[...el.querySelectorAll('tr')]
        .map(tr=>[...tr.querySelectorAll('th,td')]
          .map(c=>(c.textContent||'').trim()))
        .filter(r=>r.some(Boolean));

      if(rows.length)sections.push({type:'table',rows});
      return;
    }

    if(el.classList?.contains('total')){
      sections.push({
        type:'total',
        text:(el.textContent||'').trim()
      });
      return;
    }

    if(/^H[2-6]$/.test(el.tagName)){
      const text=(el.textContent||'').trim();
      if(text)sections.push({type:'heading',text});
      return;
    }

    if(el.tagName==='P'){
      const text=(el.textContent||'').trim();
      if(text)sections.push({type:'p',text});
      return;
    }

    [...el.children].forEach(addElement);
  };

  [...host.children].forEach(addElement);

  if(!sections.length){
    const text=htmlToText(body);
    if(text)sections.push({type:'p',text});
  }

  return sections;
}


let pdfLogoCache=null;

async function loadPdfLogo(){
  if(pdfLogoCache) return pdfLogoCache;

  try{
    const res=await fetch('./assets/studiodesk-mark.png',{cache:'force-cache'});

    if(!res.ok){
      throw new Error('StudioDesk logo could not be loaded.');
    }

    const blob=await res.blob();

    const img=await new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(blob);
      const el=new Image();

      el.onload=()=>{
        URL.revokeObjectURL(url);
        resolve(el);
      };

      el.onerror=(err)=>{
        URL.revokeObjectURL(url);
        reject(err);
      };

      el.src=url;
    });

    const canvas=document.createElement('canvas');
    const size=160;

    canvas.width=size;
    canvas.height=size;

    const ctx=canvas.getContext('2d');

    ctx.fillStyle='#242E3D';
    ctx.fillRect(0,0,size,size);

    const pad=12;

    ctx.drawImage(
      img,
      pad,
      pad,
      size-(pad*2),
      size-(pad*2)
    );

    const data=canvas
      .toDataURL('image/jpeg',0.92)
      .split(',')[1];

    const bin=atob(data);

    let hex='';

    for(let i=0;i<bin.length;i++){
      hex+=bin
        .charCodeAt(i)
        .toString(16)
        .padStart(2,'0')
        .toUpperCase();
    }

    pdfLogoCache={
      hex,
      width:size,
      height:size
    };

    return pdfLogoCache;

  }catch(err){
    console.warn('PDF logo unavailable:',err);

    // PDFs should still generate even if the logo fails.
    return null;
  }
}

async function buildPdfBlob(title,body){
  const company=state.settings?.registeredCompanyName||'Wiscode Innovations Limited',reg=state.settings?.registrationNumber||'',sections=parseDocumentSections(body),logo=await loadPdfLogo();
  const objects=[];objects[1]='<< /Type /Catalog /Pages 2 0 R >>';objects[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';objects[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
  if(logo)objects[5]=`<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${logo.hex.length+1} >>\nstream\n${logo.hex}>\nendstream`;
  const pages=[],newPage=()=>pages.push([]);newPage();
  let y=720;
  const cmd=(x)=>pages[pages.length-1].push(x), ensure=(need=40)=>{if(y<70+need){newPage();y=720;return true}return false};
  const text=(t,x,yv,size=10,bold=false,color='0.141 0.180 0.239')=>cmd(`BT /${bold?'F2':'F1'} ${size} Tf ${color} rg ${x} ${yv} Td (${pdfEscape(t)}) Tj ET\n`);
  const rect=(x,yv,w,h,fill,stroke=null)=>{cmd(`${fill} rg ${x} ${yv} ${w} ${h} re f\n`);if(stroke)cmd(`${stroke} RG ${x} ${yv} ${w} ${h} re S\n`)};
  const wrapped=(t,x,width,size=10,bold=false,lh=15)=>{const max=Math.max(20,Math.floor(width/(size*.56)));for(const line of wrapPdfLine(t,max)){ensure(lh);text(line,x,y,size,bold);y-=lh}};
  const drawHeader=()=>{
    rect(0,758,595,84,'0.071 0.071 0.071');rect(0,753,595,5,'0.000 1.000 0.522');
    if(logo)cmd('q 38 0 0 38 42 782 cm /Im1 Do Q\n');
    text('WISCODE STUDIO',logo?92:42,808,9,true,'0.000 1.000 0.522');
    text(title,logo?92:42,780,20,true,'1 1 1');
    text(company+(reg?'   RC: '+reg:''),330,808,8,false,'0.72 0.72 0.72');
    text('Generated '+new Date().toLocaleDateString('en-NG'),330,792,8,false,'0.72 0.72 0.72');
  };
  drawHeader();
  y=720;
  for(const sec of sections){
    if(sec.type==='kv'){
      const h=Math.max(54,18+sec.rows.length*20);ensure(h+16);rect(38,y-h+12,519,h,'0.972 0.976 0.975','0.86 0.89 0.88');
      let yy=y-8;sec.rows.forEach(r=>{if(r.label){text(r.label.toUpperCase(),54,yy,7.5,true,'0.32 0.37 0.42');const max=Math.max(20,Math.floor(350/(10.5*.56)));const lines=wrapPdfLine(r.value||'-',max);lines.forEach((line,li)=>text(line,184,yy-li*13,10.5,true));yy-=Math.max(20,lines.length*13+6);}else{const lines=wrapPdfLine(r.value,76);lines.forEach((line,li)=>text(line,54,yy-li*14,10.5,true));yy-=Math.max(20,lines.length*14+6)}});y=Math.min(yy-12,y-h-8);
    } else if(sec.type==='table'){
      const cols=Math.max(...sec.rows.map(r=>r.length)),left=38,width=519,rowH=28;
      const colWidths=cols===4?[255,54,105,105]:Array.from({length:cols},()=>width/cols);
      const colX=[];let acc=left;colWidths.forEach(w=>{colX.push(acc);acc+=w;});
      ensure(rowH*(sec.rows.length+1)+18);
      sec.rows.forEach((r,ri)=>{rect(left,y-rowH+5,width,rowH,ri===0?'0.071 0.071 0.071':ri%2?'0.985 0.989 0.988':'0.955 0.966 0.962');r.forEach((cell,ci)=>{const val=String(cell||'-');const maxChars=Math.max(10,Math.floor((colWidths[ci]-16)/5.4));const clipped=val.length>maxChars?val.slice(0,maxChars-1)+'…':val;text(clipped,colX[ci]+10,y-13,ri===0?8.5:9.2,ri===0||ci===cols-1,ri===0?(ci===cols-1?'0.000 1.000 0.522':'1 1 1'):'0.10 0.12 0.15');});y-=rowH});y-=14;
    } else if(sec.type==='total'){
      ensure(82);
      const labelMatch=sec.text.match(/^([^:]+):/);
      const label=(labelMatch?labelMatch[1]:'TOTAL / AMOUNT').toUpperCase();
      const amount=sec.text.replace(/^.*?:\s*/,'');
      rect(310,y-60,247,64,'0.071 0.071 0.071');
      rect(310,y-60,4,64,'0.000 1.000 0.522');
      text(label,328,y-17,7.5,true,'0.000 1.000 0.522');
      text(amount,328,y-43,17,true,'1 1 1');
      y-=82;
    } else if(sec.type==='heading'){
      ensure(35);text(sec.text,38,y,13,true);y-=24;
    } else if(sec.type==='p'){
      ensure(35);wrapped(sec.text.replace(/bank_transfer/g,'Bank Transfer'),38,515,10,false,15);y-=8;
    }
  }
  const pageNums=[];let next=logo?6:5;pages.forEach(()=>{pageNums.push(next);next+=2});objects[2]=`<< /Type /Pages /Count ${pages.length} /Kids [${pageNums.map(n=>n+' 0 R').join(' ')}] >>`;
  pages.forEach((parts,idx)=>{const pn=pageNums[idx],cn=pn+1;let c=parts.join('');c+=`0.89 0.91 0.92 RG 38 45 519 0 re S\n`;c+=`BT /F1 8 Tf 0.42 0.46 0.52 rg 38 28 Td (Wiscode Studio - StudioDesk Official Document - Page ${idx+1}/${pages.length}) Tj ET\n`;const xobj=logo?' /XObject << /Im1 5 0 R >>':'';objects[pn]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobj} >> /Contents ${cn} 0 R >>`;objects[cn]=`<< /Length ${c.length} >>\nstream\n${c}endstream`});
  let pdf='%PDF-1.4\n%StudioDesk\n',offsets=[0];for(let i=1;i<objects.length;i++){if(!objects[i])continue;offsets[i]=pdf.length;pdf+=`${i} 0 obj\n${objects[i]}\nendobj\n`}const xref=pdf.length;pdf+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`;for(let i=1;i<objects.length;i++)pdf+=objects[i]?String(offsets[i]).padStart(10,'0')+' 00000 n \n':'0000000000 00000 f \n';pdf+=`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;return new Blob([pdf],{type:'application/pdf'});
}
function documentHtml(title,body,pdfUrl,fileName){const logoUrl=new URL('./assets/studiodesk-mark.png',location.href).href;return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>*{box-sizing:border-box}body{font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;color:#121212;margin:0;background:#121212}.toolbar{position:sticky;top:0;z-index:4;display:flex;gap:10px;flex-wrap:wrap;padding:14px max(16px,calc((100vw - 880px)/2));background:#181818;border-bottom:1px solid rgba(255,255,255,.08)}.toolbar button,.toolbar a{border:0;border-radius:12px;padding:10px 16px;text-decoration:none;font:700 13px system-ui,sans-serif;cursor:pointer}.primary{background:#00FF85;color:#07140D}.secondary{background:#252525;color:#FFFFFF;border:1px solid rgba(255,255,255,.12)}.sheet{max-width:880px;margin:28px auto;padding:54px;background:#FFFFFF;border-radius:24px;min-height:1040px;box-shadow:0 28px 80px rgba(0,0,0,.45)}.brand{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #121212;padding-bottom:20px;gap:20px}.brand-left{display:flex;gap:16px;align-items:center}.brand img{width:52px;height:52px;object-fit:contain;border-radius:14px;background:#121212;padding:8px}.brand h1{margin:4px 0 0;font-size:28px;letter-spacing:-.03em}.mint{color:#00A859;font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase}.meta{color:#5A6472;font-size:12px;text-align:right;line-height:1.6}.total{font-size:26px;font-weight:800;text-align:right;margin-top:20px}.box{border:1px solid #E3E7EC;background:#F8FAFA;border-radius:16px;padding:18px 20px;margin:18px 0;line-height:1.7}table{width:100%;border-collapse:collapse;margin:22px 0;border-radius:14px;overflow:hidden}th,td{text-align:left;padding:13px 14px;border-bottom:1px solid #EAECEF;vertical-align:top;font-size:14px}th{background:#121212;color:#FFFFFF;font-size:11px;letter-spacing:.12em;text-transform:uppercase}th:last-child,td:last-child{text-align:right}footer{margin-top:44px;color:#687280;font-size:12px;border-top:1px solid #E5E8EC;padding-top:16px;display:flex;justify-content:space-between}@media(max-width:700px){.sheet{margin:0;padding:28px 20px;border-radius:0;min-height:100vh;box-shadow:none}.brand{display:grid}.meta{text-align:left}.toolbar{padding:10px}.toolbar>*{flex:1;text-align:center}}@media print{body{background:#FFFFFF}.toolbar{display:none}.sheet{box-shadow:none;margin:0;padding:20px;max-width:none;border-radius:0}.brand{break-inside:avoid}}</style></head><body><div class="toolbar"><button class="primary" onclick="window.print()">Print / Save PDF</button><a class="secondary" id="downloadPdf" href="${pdfUrl}" download="${fileName}">Download PDF</a><button class="secondary" id="sharePdf">Share PDF</button></div><div class="sheet"><div class="brand"><div class="brand-left"><img src="${logoUrl}" alt="Wiscode Studio"><div><div class="mint">WISCODE STUDIO</div><h1>${esc(title)}</h1></div></div><div class="meta"><strong>${esc(state.settings?.registeredCompanyName||'Wiscode Innovations Limited')}</strong><br>${esc(state.settings?.registrationNumber||'Official Studio Record')}</div></div>${body}<footer><span>Generated by StudioDesk · Wiscode Studio</span><span>${new Date().toLocaleString('en-NG')}</span></footer></div><script>document.getElementById('sharePdf').onclick=async()=>{try{const r=await fetch(${JSON.stringify(pdfUrl)});const blob=await r.blob();const file=new File([blob],${JSON.stringify(fileName)},{type:'application/pdf'});if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){await navigator.share({title:${JSON.stringify(title)},files:[file]})}else{document.getElementById('downloadPdf').click();}}catch(e){console.error(e);document.getElementById('downloadPdf').click()}}</script></body></html>`;}
async function openPrintDocument(title,body){try{const pdfBlob=await buildPdfBlob(title,body),pdfUrl=URL.createObjectURL(pdfBlob),fileName=(safeFile(title)||'StudioDesk-document')+'.pdf',html=documentHtml(title,body,pdfUrl,fileName),htmlUrl=URL.createObjectURL(new Blob([html],{type:'text/html'}));const w=window.open(htmlUrl,'_blank');if(!w){URL.revokeObjectURL(htmlUrl);toast('Allow pop-ups to preview this document.','error');return;}setTimeout(()=>URL.revokeObjectURL(htmlUrl),60000);setTimeout(()=>URL.revokeObjectURL(pdfUrl),300000);}catch(err){console.error(err);toast('Could not build this document.','error');}}
async function shareDocumentPdf(title,body){try{const blob=await buildPdfBlob(title,body),file=new File([blob],(safeFile(title)||'StudioDesk-document')+'.pdf',{type:'application/pdf'});if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){await navigator.share({title,files:[file]});return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('PDF downloaded. Share it from your device.');}catch(e){if(e?.name!=='AbortError'){console.error(e);toast('Could not share the PDF.','error')}}}
function normalizeLineItems(raw){
  if(!Array.isArray(raw))return [];
  return raw.map(item=>{
    const description=String(item?.description||item?.name||'').trim();
    const qty=Math.max(1,Number(item?.qty??item?.quantity??1)||1);
    const unitPrice=Math.max(0,Number(item?.unitPrice??item?.price??0)||0);
    return {description,qty,unitPrice,total:qty*unitPrice};
  }).filter(x=>x.description||x.unitPrice>0);
}
function invoiceBreakdown(i,projectOverride=null){
  const p=projectOverride||projectById(i?.projectId);
  const currency=i?.currency||'NGN';
  const rawItems=normalizeLineItems(i?.lineItems);
  const items=rawItems.length?rawItems:[{
    description:i?.milestoneLabel||p?.scopeLabel||p?.name||'Professional creative services',
    qty:1,
    unitPrice:Number(i?.amount||0),
    total:Number(i?.amount||0),
  }];
  const subtotal=rawItems.length?items.reduce((s,x)=>s+x.total,0):Number(i?.subtotal??i?.amount??0);
  const discount=Math.max(0,Number(i?.discount||0));
  const taxRate=Math.max(0,Number(i?.taxRate||0));
  const taxable=Math.max(0,subtotal-discount);
  const taxAmount=i?.taxAmount!==undefined&&!rawItems.length?Number(i.taxAmount||0):Math.round((taxable*taxRate)/100);
  const total=rawItems.length?Math.max(0,taxable+taxAmount):Number(i?.amount||0);
  const paid=Number(i?.paidAmount||0);
  const balance=i?.balance!==undefined?Number(i.balance):Math.max(0,total-paid);
  return {items,subtotal,discount,taxRate,taxAmount,total,paid,balance,currency,hasCustomItems:rawItems.length>0};
}
function latestVerifiedPaymentFor(invoice){
  if(!invoice)return null;
  const found=(state.workspace.payments||[])
    .filter(x=>x.invoiceId===invoice.id&&x.status==='verified')
    .sort((a,b)=>String(b.verifiedAt||b.createdAt).localeCompare(String(a.verifiedAt||a.createdAt)))[0];
  if(found)return found;
  if(Number(invoice.paidAmount||0)>0){
    return {id:invoice.id,invoiceId:invoice.id,amount:Number(invoice.paidAmount),currency:invoice.currency||'NGN',method:'bank_transfer',reference:invoice.invoiceNo||'VERIFIED',status:'verified',verifiedAt:invoice.updatedAt||invoice.issuedAt||new Date().toISOString()};
  }
  return null;
}
function receiptNoFor(invoice,payment){
  return 'RCT-'+String(payment?.id||invoice?.id||'000000').replace(/[^a-z0-9]/gi,'').slice(0,8).toUpperCase();
}
function receiptDocumentTitle(i,payment){
  const p=projectById(i.projectId);
  const receiptNo=receiptNoFor(i,payment);
  const client=i.clientName||p?.clientName||'Client';
  return `${receiptNo} — ${client}`;
}
function invoiceDoc(i,receipt=false,payment=null){
  const p=projectById(i.projectId),bd=invoiceBreakdown(i,p),currency=i.currency||payment?.currency||bd.currency||'NGN';
  const paidNow=receipt?Number(payment?.amount||i.paidAmount||0):bd.total;
  const status=receipt?'<p><strong>OFFICIAL PAYMENT RECEIPT · PAYMENT VERIFIED</strong></p>':'';
  const account=receipt?null:invoicePaymentDetails(i.paymentDetails);
  const paymentInstructions=receipt?'':`<h3>Payment details</h3><div class="box"><strong>Account name:</strong> ${esc(account.accountName)}<br><strong>Bank:</strong> ${esc(account.bank)}<br><strong>Account number:</strong> ${esc(account.accountNumber)}<br><strong>Phone number:</strong> ${esc(account.phone)}</div>`;
  const itemRows=bd.items.map(x=>`<tr><td>${esc(x.description)}</td><td>${x.qty}</td><td>${fmt(x.unitPrice,currency)}</td><td><strong>${fmt(x.total,currency)}</strong></td></tr>`).join('');
  const summaryLines=[
    `<strong>Subtotal:</strong> ${fmt(bd.subtotal,currency)}`,
    bd.discount>0?`<strong>Discount:</strong> -${fmt(bd.discount,currency)}`:'',
    bd.taxRate>0?`<strong>Tax (${bd.taxRate}%):</strong> ${fmt(bd.taxAmount,currency)}`:'',
    `<strong>Invoice total:</strong> ${fmt(bd.total,currency)}`,
  ].filter(Boolean).join('<br>');
  const detail=receipt
    ?`<div class="box">${summaryLines}<br><strong>Payment method:</strong> ${esc(String(payment?.method||'Bank Transfer').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase()))}<br><strong>Reference:</strong> ${esc(payment?.reference||'—')}<br><strong>Remaining balance:</strong> ${fmt(i.balance??bd.balance,currency)}</div>`
    :`<div class="box">${summaryLines}<br><strong>Balance due:</strong> ${fmt(i.balance??bd.total,currency)}<br><strong>Due:</strong> ${esc(i.dueDate||'As agreed')}</div>`;
  const noteBlock=i.notes?`<p><strong>Notes:</strong> ${esc(i.notes)}</p>`:'';
  return `${status}<div class="box"><strong>${receipt?'Receipt':'Invoice'} No.</strong> ${esc(receipt?receiptNoFor(i,payment):(i.invoiceNo||i.id))}<br>${receipt?`<strong>Invoice Ref:</strong> ${esc(i.invoiceNo||i.id)}<br>`:''}<strong>Client:</strong> ${esc(i.clientName||p?.clientName||'Client')}<br><strong>Project:</strong> ${esc(p?.name||'—')}<br><strong>Date:</strong> ${dateLabel(receipt?(payment?.verifiedAt||payment?.createdAt):(i.issuedAt||i.createdAt))}</div><table><tr><th>Item / Deliverable</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr>${itemRows}</table><p class="total">${receipt?'Amount received':'Total'}: <strong>${fmt(paidNow,currency)}</strong></p>${detail}${noteBlock}${paymentInstructions}`;
}
function contractDoc(c){const p=projectById(c.projectId),ms=c.milestones||[];return `<div class="box"><strong>Client:</strong> ${esc(p?.clientName||'Client')}<br><strong>Project:</strong> ${esc(p?.name||'—')}<br><strong>Status:</strong> ${esc(c.status||'draft')}<br><strong>Contract value:</strong> ${fmt(c.value,c.currency||'NGN')}</div><h3>Scope & terms</h3><p>${esc(c.terms||'No terms summary recorded.').replaceAll('\n','<br>')}</p>${ms.length?`<h3>Payment milestones</h3><table><tr><th>Milestone</th><th>Amount</th></tr>${ms.map(m=>`<tr><td>${esc(m.label||'Milestone')}</td><td>${fmt(m.amount,c.currency||'NGN')}</td></tr>`).join('')}</table>`:''}${c.documentUrl?`<p><strong>Attached signed agreement:</strong> ${esc(c.documentUrl)}</p>`:''}`;}
async function shareInvoice(i){return shareDocumentPdf(i.invoiceNo||'Invoice',invoiceDoc(i));}
function financeRows(period=state.financePeriod){const now=new Date(),start=new Date(now);if(period==='month')start.setDate(1);else if(period==='quarter'){start.setMonth(Math.floor(now.getMonth()/3)*3,1)}else if(period==='year')start.setMonth(0,1);else start.setFullYear(1970,0,1);start.setHours(0,0,0,0);const d=x=>{const v=x?.date||x?.verifiedAt||x?.issuedAt||x?.createdAt;const z=v?.toDate?.()||new Date(v||0);return z>=start&&z<=now};return {payments:state.workspace.payments.filter(x=>x.status==='verified'&&d(x)),expenses:state.workspace.expenses.filter(x=>x.status==='recorded'&&d(x)),invoices:state.workspace.invoices.filter(x=>isReceivableInvoice(x)&&d(x))};}
function exportFinanceCSV(){const r=financeRows(),lines=[['Type','Date','Reference','Client/Project','Amount','Currency','Status']];r.payments.forEach(x=>lines.push(['Payment',dateLabel(x.verifiedAt||x.createdAt),x.reference||'',projectById(x.projectId)?.name||'',x.amount,x.currency||'NGN',x.status]));r.expenses.forEach(x=>lines.push(['Expense',x.date||dateLabel(x.createdAt),x.reference||'',x.item||'',-Number(x.amount||0),x.currency||'NGN',x.status]));r.invoices.forEach(x=>lines.push(['Invoice',dateLabel(x.issuedAt||x.createdAt),x.invoiceNo||'',x.clientName||'',x.amount,x.currency||'NGN',x.status]));const csv=lines.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`StudioDesk-finance-${state.financePeriod}-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(a.href);}
function printFinanceReport(){const r=financeRows(),received=r.payments.reduce((s,x)=>s+Number(x.amount||0),0),spent=r.expenses.reduce((s,x)=>s+Number(x.amount||0),0),invoiced=r.invoices.reduce((s,x)=>s+Number(x.amount||0),0);openPrintDocument(`Finance Report — ${state.financePeriod}`,`<div class="box"><p>Verified received: <strong>${fmt(received)}</strong></p><p>Issued invoices: <strong>${fmt(invoiced)}</strong></p><p>Recorded expenses: <strong>${fmt(spent)}</strong></p><p class="total">Net cash position: <strong>${fmt(received-spent)}</strong></p></div><table><tr><th>Type</th><th>Reference</th><th>Amount</th></tr>${r.payments.map(x=>`<tr><td>Payment</td><td>${esc(x.reference||projectById(x.projectId)?.name||'')}</td><td>${fmt(x.amount,x.currency||'NGN')}</td></tr>`).join('')}${r.expenses.map(x=>`<tr><td>Expense</td><td>${esc(x.item||'')}</td><td>-${fmt(x.amount,x.currency||'NGN')}</td></tr>`).join('')}</table>`);}
async function enableNotifications(){if(!('Notification'in window))throw new Error('Notifications are not supported on this device/browser.');const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('Notification permission was not granted.');localStorage.setItem('studiodeskNotifications','on');toast('Work reminders enabled.');sendWorkReminder();}
function sendWorkReminder(){if(Notification.permission!=='granted'||localStorage.getItem('studiodeskNotifications')!=='on')return;const uid=state.authUser?.uid;const open=state.workspace.tasks.filter(t=>!t.archived&&!['completed','done'].includes(t.status)&&(!uid||!t.assigneeIds?.length||t.assigneeIds.includes(uid)));if(open.length)new Notification('StudioDesk — active work',{body:`${open.length} unfinished task${open.length===1?'':'s'} need attention.`,icon:'./assets/studiodesk-mark.png',tag:'studiodesk-active-work'});}
function testNotification(){if(!('Notification'in window))throw new Error('Notifications are not supported on this browser.');if(Notification.permission!=='granted')throw new Error('Enable work reminders first, then test again.');new Notification('StudioDesk — test reminder',{body:'Notifications are working. Active work reminders can appear while StudioDesk is running.',icon:'./assets/studiodesk-mark.png',tag:'studiodesk-test-'+Date.now()});toast('Test notification sent.');}
const toast=(message,tone='success')=>{state.toast={message,tone};render();setTimeout(()=>{state.toast=null;render();},3200);};
const AUTH_ERROR_MESSAGES={
  'auth/invalid-credential':'Incorrect email or password. Double-check your details, use "Forgot password?", or continue with Google if your account uses Google sign-in.',
  'auth/wrong-password':'Incorrect password. Try again or use "Forgot password?".',
  'auth/user-not-found':'No StudioDesk account was found for that email address.',
  'auth/invalid-email':'Please enter a valid email address.',
  'auth/email-already-in-use':'An account with that email already exists. Try signing in instead.',
  'auth/weak-password':'Password is too weak. Use at least 8 characters.',
  'auth/too-many-requests':'Too many failed sign-in attempts. Please wait a few minutes or reset your password.',
  'auth/user-disabled':'This account has been disabled. Contact a StudioDesk administrator.',
  'auth/popup-closed-by-user':'Google sign-in was cancelled before completing.',
  'auth/popup-blocked':'Pop-up was blocked by your browser. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain':'This domain is not authorized for Google sign-in in Firebase Authentication. Add this host to Firebase Console → Authentication → Settings → Authorized domains, or sign in with email and password.',
  'auth/network-request-failed':'Could not reach Firebase Authentication. Check your internet connection and try again.',
};
const friendlyAuthError=err=>AUTH_ERROR_MESSAGES[err?.code]||err?.message||'Authentication failed. Please try again.';
const runAction=async(fn,button=null)=>{try{if(button)button.disabled=true;return await fn();}catch(err){const isAuthErr=typeof err?.code==='string'&&err.code.startsWith('auth/');if(!isAuthErr)console.error(err);toast(isAuthErr?friendlyAuthError(err):(err?.message||'The action failed. Nothing was changed.'),'error');return null;}finally{if(button&&button.isConnected)button.disabled=false;}};
const rolesOf=(profile=state.profile)=>{const roles=Array.isArray(profile?.roles)?profile.roles.filter(Boolean):[];if(roles.length)return [...new Set(roles)];const legacy=profile?.role;return legacy&&!['pending','rejected'].includes(legacy)?[legacy]:[];};
const primaryRole=(profile=state.profile)=>{const roles=rolesOf(profile);const preferred=state.workspaceRole||profile?.defaultWorkspace;if(preferred&&roles.includes(preferred)&&(preferred!=='client'||roles.length===1))return preferred;const order=['owner','admin','project_manager','lead_designer','designer','worker','finance','client'];return order.find(r=>roles.includes(r))||profile?.requestedRole||'pending';};
const actualRole=()=>primaryRole(); const effectiveRole=()=>state.previewRole||actualRole();
const hasActualRole=r=>rolesOf().includes(r);
const isOwner=()=>hasActualRole('owner')||hasActualRole('admin'); // account-level privilege; used for full-data subscription / preview availability
const ownerWorkspace=()=>['owner','admin'].includes(effectiveRole());
const financeWorkspace=()=>effectiveRole()==='finance';
const workerWorkspace=()=>isWorkerRole(effectiveRole());
const canOperateProjects=()=>ownerWorkspace()||workerWorkspace();
const canDraftCommercial=()=>ownerWorkspace()||financeWorkspace()||workerWorkspace();
const canFinalizeCommercial=()=>ownerWorkspace()||financeWorkspace();
const canVerifyPayments=()=>ownerWorkspace()||financeWorkspace();
const isMainOwner=()=>hasActualRole('owner')&&effectiveRole()==='owner';
const canManageProject=p=>Boolean(p)&&(ownerWorkspace()||(workerWorkspace()&&p.managementUserIds?.includes(state.authUser?.uid)));
const canOperateTask=t=>Boolean(t)&&(canManageProject(projectById(t.projectId))||(workerWorkspace()&&t.assigneeIds?.includes(state.authUser?.uid)));
const canDraftProjectCommercial=p=>canFinalizeCommercial()||canManageProject(p);
const canUseCreativeProject=p=>Boolean(p)&&(ownerWorkspace()||(workerWorkspace()&&p.accessUserIds?.includes(state.authUser?.uid)));
const canManageClients=()=>ownerWorkspace()||['project_manager','lead_designer'].includes(effectiveRole());
const canEditClient=c=>Boolean(c)&&(canManageClients()||(workerWorkspace()&&c.createdBy===state.authUser?.uid));
const projectValue=p=>Number(p?.contractValue??p?.totalValue??0);
const activeWorkers=()=>state.workspace.users.filter(u=>u.status==='active'&&rolesOf(u).some(isWorkerRole));
const personName=uid=>state.workspace.users.find(u=>u.id===uid)?.displayName||uid?.slice(0,8)||'Unassigned';
const isReceivableInvoice=i=>!['draft','void','superseded','cancelled'].includes(i?.status);
const disposableProject=p=>Boolean(p)&&(p.isTest===true||(!invoicesFor(p.id).some(i=>(i.status||'draft')!=='draft')&&!state.workspace.payments.some(x=>x.projectId===p.id&&x.status==='verified')&&!state.workspace.expenses.some(x=>x.projectId===p.id&&x.status==='recorded')&&!state.workspace.contracts.some(c=>c.projectId===p.id&&(c.status||'draft')!=='draft')));
const ROLE_OPTIONS=[['client','Client'],['worker','Worker'],['designer','Designer'],['lead_designer','Lead Designer'],['project_manager','Project Manager'],['finance','Finance'],['admin','Administrator']];
const roleLabel=r=>ROLE_OPTIONS.find(x=>x[0]===r)?.[1]||String(r||'').replaceAll('_',' '); const isWorkerRole=r=>['worker','designer','lead_designer','project_manager'].includes(r);
const projects=()=>{let rows=state.workspace.projects.filter(p=>state.showArchivedProjects&&ownerWorkspace()?true:!p.archived);const role=effectiveRole(),uid=state.authUser?.uid;if(role==='client')rows=state.profile?.clientId?rows.filter(p=>p.clientId===state.profile.clientId):rows.filter(p=>p.clientUserIds?.includes(uid));else if(isWorkerRole(role)&&!ownerWorkspace())rows=rows.filter(p=>p.accessUserIds?.includes(uid));return rows;};
const projectById=id=>state.workspace.projects.find(p=>p.id===id);
const tasksFor=id=>effectiveRole()==='client'?[]:state.workspace.tasks.filter(t=>t.projectId===id&&!t.archived).sort((a,b)=>(a.sortOrder||0)-(b.sortOrder||0));
const clientInvoices=()=>state.workspace.invoices.filter(i=>i.clientId===state.profile?.clientId&&i.clientVisible===true&&!['draft','void','superseded','cancelled'].includes(i.status));
const clientPayments=()=>state.workspace.payments.filter(p=>p.clientId===state.profile?.clientId);
const clientById=id=>state.workspace.clients.find(c=>c.id===id);
const contractFor=id=>state.workspace.contracts.find(c=>c.projectId===id&&!c.archived&&(effectiveRole()!=='client'||c.clientVisible===true));
const invoicesFor=id=>state.workspace.invoices.filter(i=>i.projectId===id&&(effectiveRole()!=='client'||(i.clientVisible===true&&!['draft','void','superseded','cancelled'].includes(i.status))));
const moodboardsFor=id=>state.workspace.moodboards.filter(m=>m.projectId===id&&(effectiveRole()!=='client'||m.clientVisible===true));
const moodItems=id=>state.workspace.moodboardItems.filter(i=>i.moodboardId===id&&(effectiveRole()!=='client'||i.clientVisible===true)).sort((a,b)=>(a.sortOrder||0)-(b.sortOrder||0));

function logo(size='normal'){return `<img class="brand-mark ${size}" src="./assets/studiodesk-mark.png" alt="StudioDesk">`;}
function icon(name){const map={home:'⌂',projects:'▣',tasks:'✓',clients:'◎',more:'•••',team:'♙',finance:'₦',services:'◇',packages:'▦',contracts:'▤',portfolio:'▱',settings:'⚙',mood:'▧',logout:'↗'};return `<span class="ui-icon">${map[name]||'•'}</span>`;}

const NAV={owner:[['dashboard','Home','home'],['projects','Projects','projects'],['clients','Client Vaults','clients'],['finance','Finance','finance']]};
function navFor(role){return role==='client'?[]:NAV.owner;}
function routeTitle(){const labels={dashboard:'Overview',projects:'Projects',tasks:'Tasks',clients:'Client Vaults',team:'Team',finance:'Finance',services:'Services & Pricing',packages:'Package Templates',contracts:'Contracts',portfolio:'Portfolio',settings:'Settings',reviews:'Reviews'};return labels[state.route]||'StudioDesk';}
function toastView(){return state.toast?`<div class="toast ${state.toast.tone}"><b>${state.toast.tone==='error'?'!':'✓'}</b>${esc(state.toast.message)}</div>`:'';}
function rolePill(){const role=effectiveRole();return `<span class="role-pill">${state.previewRole?'Previewing ':''}${esc(role.replaceAll('_',' '))}</span>`;}
function profileMenu(){if(!state.profileMenu)return'';const realRoles=rolesOf().filter(r=>r!=='client');const switcher=realRoles.length>1?`<div class="menu-section"><span>Switch workspace</span>${realRoles.map(r=>`<button class="${actualRole()===r?'menu-active':''}" data-workspace-role="${r}">${esc(r.replaceAll('_',' '))}${actualRole()===r?' ✓':''}</button>`).join('')}</div>`:'';const preview=isOwner()?`<div class="menu-section"><span>Preview experience</span><button data-preview-role="">Real workspace</button><button data-preview-role="worker">Worker preview</button><button data-preview-role="finance">Finance preview</button></div>`:'';return `<div class="profile-menu"><div class="profile-menu-head"><div class="avatar large">${state.profile?.profilePhotoUrl?`<img src="${esc(state.profile.profilePhotoUrl)}" alt="">`:esc((state.profile?.displayName||'W')[0])}</div><div><strong>${esc(state.profile?.displayName||'Studio user')}</strong><small>${esc(actualRole().replaceAll('_',' '))} · ${esc(state.profile?.email||'')}</small></div></div>${switcher}${preview}<button data-route="settings">${icon('settings')} Settings</button><button data-action="signout" class="danger-row">${icon('logout')} Sign out</button></div>`;}
function moreMenu(){return '';}
function shell(content){const role=effectiveRole(),nav=navFor(role);document.documentElement.dataset.theme=state.theme;return `<div class="app-shell"><aside class="sidebar"><button class="brand-lockup" data-route="dashboard">${logo()}<span><strong>StudioDesk</strong><small>Wiscode Studio</small></span></button><div class="role-banner">${rolePill()}</div><nav>${nav.filter(x=>x[0]!=='more').map(([r,l,i])=>`<button class="${state.route===r?'active':''}" data-route="${r}">${icon(i)}<span>${l}</span></button>`).join('')}</nav><div class="sidebar-extra"><button data-route="settings">${icon('settings')}<span>Settings</span></button></div></aside><main><header class="topbar"><div><span class="top-kicker">STUDIODESK</span><h1>${esc(routeTitle())}</h1></div><div class="top-actions">${canOperateProjects()?'<button class="primary-button compact" data-action="open-new-project">+ New project</button>':''}<button class="avatar-button" data-action="toggle-profile">${state.profile?.profilePhotoUrl?`<img src="${esc(state.profile.profilePhotoUrl)}" alt="Profile">`:esc((state.profile?.displayName||'W')[0])}</button>${profileMenu()}</div></header><section class="page">${state.previewRole?`<div class="preview-banner"><span>You are previewing the <b>${esc(state.previewRole)}</b> experience. Your real permissions are still ${esc(actualRole())}.</span><button data-preview-role="">Exit preview</button></div>`:''}${content}</section></main><nav class="mobile-nav">${nav.map(([r,l,i])=>`<button class="${state.route===r?'active':''}" ${r==='more'?'data-action="open-more"':`data-route="${r}"`}>${icon(i)}<span>${l}</span></button>`).join('')}</nav>${moreMenu()}${state.modal}${toastView()}</div>`;}

function publicLanding(){return authView();}
function publicServiceGrid(){const rows=state.publicServices.length?state.publicServices:(state.workspace.services||[]).filter(s=>s.published);if(!rows.length)return `<div class="empty-public"><h3>Service catalogue is being curated.</h3><p>Use the portal or contact Wiscode Studio for a custom quote.</p><button class="dark-button" data-action="show-login">Open portal</button></div>`;return `<div class="public-service-grid">${rows.map(s=>`<article><span class="service-category">${esc(categoryName(s.categoryId))}</span><h3>${esc(s.name)}</h3><p>${esc(s.description||'')}</p><strong>${priceLabel(s)}</strong><button data-action="request-service" data-service-id="${s.id}">Request service</button></article>`).join('')}</div>`;}

function authView(){document.documentElement.dataset.theme=state.theme;return `<div class="auth-stage"><div class="auth-card"><div class="auth-brand">${logo('large')}<div><span class="eyebrow">StudioDesk</span><h1>${state.signupMode?'Create account':'Welcome back'}</h1></div></div>${state.loginMessage?`<div class="info-box">${esc(state.loginMessage)}</div>`:''}${state.signupMode?signupForm():loginForm()}</div>${toastView()}</div>`;}
function loginForm(){return `<form id="login-form" class="stack-form"><label>Email<input type="email" name="email" value="${esc(state.loginEmail||'')}" required autocomplete="email"></label><label>Password<div class="password-field"><input type="password" name="password" required autocomplete="current-password"><button type="button" data-toggle-password aria-label="Show password">Show</button></div></label><button class="primary-button" type="submit">Sign in</button><button class="text-button" type="button" data-action="forgot-password">Forgot password?</button></form><div class="auth-divider"><span>or</span></div><button class="google-button" data-action="google-login"><b>G</b> Continue with Google</button><p class="auth-switch">New here? <button data-action="toggle-signup">Create an account</button></p>`;}
function signupForm(){return `<form id="signup-form" class="stack-form"><div class="form-grid two"><label>Full name<input name="name" required></label><label>Account type<select name="requestedRole"><option value="worker">Worker / Team member</option></select></label></div><label>Email<input type="email" name="email" required autocomplete="email"></label><label>Password<div class="password-field"><input type="password" name="password" minlength="8" required autocomplete="new-password"><button type="button" data-toggle-password aria-label="Show password">Show</button></div></label><label>Confirm password<div class="password-field"><input type="password" name="confirmPassword" minlength="8" required autocomplete="new-password"><button type="button" data-toggle-password aria-label="Show password">Show</button></div></label><label class="toggle-line"><input type="checkbox" name="acceptTerms" required> I accept the StudioDesk account terms.</label><button class="primary-button" type="submit">Create account</button></form><p class="small-copy">Worker accounts remain pending until an owner/admin approves and assigns a role.</p><p class="auth-switch">Already registered? <button data-action="toggle-signup">Sign in</button></p>`;}

function workspaceChooserView(){const rs=rolesOf();return `<div class="workspace-choice-stage"><div class="workspace-choice-card">${logo('large')}<span class="eyebrow">One identity · multiple workspaces</span><h1>How are you entering StudioDesk?</h1><p>Your email stays the same. Choose the role you want to use for this session; you can switch later from your profile menu.</p><div class="workspace-choice-grid">${rs.map(r=>`<button data-workspace-role="${r}"><strong>${esc(roleLabel(r))}</strong><small>${r==='client'?'Projects, reviews, billing and deliveries':r==='finance'?'Invoices, payments, contracts and reconciliation':r==='owner'||r==='admin'?'Company-wide operations and permissions':'Projects, clients, tasks and creative production'}</small><span>Continue →</span></button>`).join('')}</div><button class="text-button danger" data-action="signout">Sign out</button></div></div>`;}
function pendingView(){return shell(`<div class="center-state"><span class="status-chip amber">Pending approval</span><h2>Your account is waiting for approval.</h2><p>${esc(state.profile?.requestedRole==='worker'?'An owner/admin must approve your team account and assign your role before work becomes visible.':'Your portal access is being prepared. An administrator may need to connect you to your client record.')}</p><div class="button-row"><button class="glass-button" data-route="settings">Profile settings</button><button class="dark-button" data-action="signout">Sign out</button></div></div>`);}

function dashboard(){const role=effectiveRole();if(['owner','admin'].includes(role))return ownerDashboard();if(role==='finance')return financeDashboard();if(role==='client')return clientDashboard();return workerDashboard();}
function ownerDashboard(){const active=projects().filter(p=>!p.archived&&!['closed','completed'].includes(p.status)),open=state.workspace.tasks.filter(t=>!t.archived&&!['done','approved','completed'].includes(t.status)),today=new Date().toLocaleDateString('en-CA'),due=open.filter(t=>t.deadline&&t.deadline<=today),issued=state.workspace.invoices.filter(isReceivableInvoice),currencies=[...new Set(issued.map(i=>i.currency||'NGN'))],balances=currencies.map(c=>fmt(issued.filter(i=>(i.currency||'NGN')===c).reduce((sum,i)=>sum+Number(i.balance||0),0),c)).join(' · ')||fmt(0);return shell(`<div class="page-heading"><div><span class="eyebrow">COMMAND CENTER</span><h2>${nowGreeting()}, ${esc(state.profile?.displayName||'Wisdom')}.</h2></div></div><div class="metrics">${metric('Active projects',active.length,'In progress')}${metric('Tasks due',due.length,'Due today or overdue')}${metric('Outstanding',balances,'Issued invoices')}</div><section class="panel trends-panel"><div id="task-trends-chart-root"></div></section><section class="panel"><div class="panel-head"><h3>Needs attention</h3></div>${actionQueue()}</section><section class="panel"><div class="panel-head"><h3>Active projects</h3><button data-route="projects">All projects</button></div>${projectGrid(active.slice(0,6))}</section>`);}
function metric(label,value,caption){return `<article class="metric-card"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(caption)}</small></article>`;}
function actionQueue(){const today=new Date().toLocaleDateString('en-CA'),items=[...state.workspace.tasks.filter(t=>!t.archived&&!['done','approved','completed'].includes(t.status)&&t.deadline&&t.deadline<=today).map(t=>({title:t.title,sub:`Due ${dateLabel(t.deadline)}`,route:'tasks'})),...state.workspace.invoices.filter(i=>isReceivableInvoice(i)&&Number(i.balance)>0&&i.dueDate&&i.dueDate<today).map(i=>({title:i.invoiceNo||'Invoice',sub:`Overdue · ${fmt(i.balance,i.currency||'NGN')}`,route:'finance'})),...state.workspace.payments.filter(p=>p.status==='pending_verification').map(p=>({title:'Verify payment',sub:fmt(p.amount,p.currency||'NGN'),route:'finance'}))];return items.length?`<div class="attention-list">${items.slice(0,8).map(i=>`<button data-route="${i.route}"><div><strong>${esc(i.title)}</strong><small>${esc(i.sub)}</small></div><span>›</span></button>`).join('')}</div>`:'<div class="empty-state">Nothing urgent right now.</div>';}
function financeDashboard(){const inv=state.workspace.invoices||[],payments=state.workspace.payments||[],contracts=state.workspace.contracts||[];const pending=payments.filter(p=>p.status==='pending_verification');const issued=inv.filter(isReceivableInvoice);const outstanding=issued.reduce((sum,i)=>sum+Number(i.balance||0),0);return shell(`<section class="command-hero finance-hero"><div><span class="eyebrow">Finance workspace</span><h2>${nowGreeting()}, ${esc(state.profile?.displayName||'Finance')}.</h2><p>Control invoices, payment verification, contract milestones and receivables without needing full design-production access.</p><div class="button-row"><button class="primary-button" data-route="finance">Open finance desk</button><button class="glass-button" data-route="contracts">Contracts</button></div></div><div class="health-card"><small>Payments to verify</small><strong>${pending.length}</strong><p>${fmt(outstanding)} currently outstanding on issued invoices.</p></div></section><div class="metrics">${metric('Issued invoices',issued.length,'Client-visible')}${metric('Draft invoices',inv.filter(i=>i.status==='draft').length,'Not yet sent')}${metric('Payments to verify',pending.length,'Needs confirmation')}${metric('Contracts',contracts.filter(c=>!c.archived).length,'Commercial context')}</div>`);}
function workerDashboard(){const my=state.workspace.projects;const uid=state.authUser?.uid;const tasks=state.workspace.tasks.filter(t=>t.assigneeIds?.includes(uid));return shell(`<section class="command-hero worker"><div><span class="eyebrow">My work</span><h2>${nowGreeting()}, ${esc(state.profile?.displayName||'Designer')}.</h2><p>Your assigned projects, tasks, blockers and submissions live here.</p></div><div class="health-card"><small>Open tasks</small><strong>${tasks.filter(t=>!['done','approved'].includes(t.status)).length}</strong><p>${tasks.filter(t=>t.blockedReason).length} blocked</p></div></section><div class="metrics">${metric('Assigned projects',my.length,'Authorized work')}${metric('Tasks',tasks.length,'My queue')}${metric('In review',tasks.filter(t=>t.status==='review').length,'Waiting review')}</div><section class="panel"><div class="panel-head"><div><span class="eyebrow">Next</span><h3>Task queue</h3></div><button data-route="tasks">All tasks</button></div>${taskList(tasks.slice(0,8),true)}</section>`);}
function clientDashboard(){const my=projects(),invoices=clientInvoices();const projectIds=new Set(my.map(p=>p.id)),reviews=(state.workspace.previews||[]).filter(p=>projectIds.has(p.projectId)&&p.clientVisible!==false);return shell(`<section class="command-hero client"><div><span class="eyebrow">Client portal</span><h2>${nowGreeting()}, ${esc(state.profile?.displayName||'Client')}.</h2><p>Follow assigned work, review protected previews, see issued billing and agreements, and receive final deliveries.</p><div class="button-row"><button class="primary-button" data-action="client-request">Request new work</button></div></div></section><div class="metrics">${metric('Projects',my.length,'Your workspace')}${metric('Reviews',reviews.length,'Waiting for you')}${metric('Issued invoices',invoices.length,'Billing')}</div><section class="panel"><div class="panel-head"><div><span class="eyebrow">Projects</span><h3>Your active work</h3></div></div>${projectGrid(my)}</section>`);}

function projectsView(){return shell(`<div class="page-heading"><div><span class="eyebrow">Production</span><h2>${isWorkerRole(effectiveRole())&&!ownerWorkspace()?'My assigned projects':'Projects'}</h2><p>Your work, deadlines and payments.</p></div><div class="button-row">${ownerWorkspace()?`<button class="glass-button" data-action="toggle-archived-projects">${state.showArchivedProjects?'Hide archived':'Show archived'}</button>`:''}${canOperateProjects()?'<button class="primary-button" data-action="open-new-project">+ New project</button>':''}</div></div>${projectGrid(projects())}`);}
function projectGrid(rows){if(rows.length)return `<div class="project-grid">${rows.map(projectCard).join('')}</div>`;const clientMode=effectiveRole()==='client';return `<div class="empty-state large"><h3>${clientMode?'No active projects yet.':'No projects yet.'}</h3><p>${clientMode?'Projects assigned to your client account will appear here with reviews, billing, agreements and deliveries.':'Start with the client and the work agreed.'}</p>${canOperateProjects()?'<button class="primary-button" data-action="open-new-project">Create project</button>':''}</div>`;}
function projectCard(p){const ts=tasksFor(p.id),done=ts.filter(t=>['done','approved'].includes(t.status)).length,progress=ts.length?Math.round(done/ts.length*100):Number(p.progress||0);const assigned=(p.workerIds||[]).map(personName).slice(0,2);return `<article class="project-card ${p.archived?'archived-card':''}" data-open-project="${p.id}"><div class="project-top"><span class="status-chip ${p.archived?'muted':p.isTest?'amber':'mint'}">${p.isTest?'TEST · ':''}${esc((p.status||'active').replaceAll('_',' '))}</span><span>${dateLabel(p.deadline)}</span></div><h3>${esc(p.name||'Untitled')}</h3><p>${esc(p.clientName||'No client')} · ${esc(projectTypeLabel(p.type))}</p>${assigned.length?`<small class="assignment-line">Assigned: ${esc(assigned.join(', '))}${(p.workerIds||[]).length>2?' + more':''}</small>`:'<small class="assignment-line">Unassigned production</small>'}<div class="project-progress"><div><span>Progress</span><b>${progress}%</b></div><div class="progress"><span style="width:${progress}%"></span></div></div><div class="project-bottom"><small>${esc(commercialLabel(p.commercialRoute))}</small><strong>${fmt(projectValue(p),p.currency||'NGN')}</strong></div></article>`;}
function projectDetail(p){const ts=tasksFor(p.id),contract=contractFor(p.id),invs=invoicesFor(p.id),boards=moodboardsFor(p.id),clientMode=effectiveRole()==='client';const received=invs.reduce((s,i)=>s+Number(i.paidAmount||0),0);const managerNames=(p.managementUserIds||[]).map(personName);const workerNames=(p.workerIds||[]).map(personName);return `<div class="modal-layer project-layer"><div class="project-detail"><div class="project-detail-head"><button class="modal-close">←</button><div><div class="project-head-badges"><span class="eyebrow">${esc(projectTypeLabel(p.type))}</span>${p.isTest&&ownerWorkspace()?'<span class="status-chip amber">TEST RECORD</span>':''}${p.archived?'<span class="status-chip muted">ARCHIVED</span>':''}</div><h2>${esc(p.name)}</h2><p>${esc(p.clientName||'No client')}</p>${clientMode?'':`<small>${managerNames.length?`Manager: ${esc(managerNames.join(', '))}`:'No project manager'} · ${workerNames.length?`Workers: ${esc(workerNames.join(', '))}`:'No workers assigned'}</small>`}</div><div class="project-head-actions">${!clientMode&&isCompletedProject(p)?`<button class="primary-button compact" data-generate-handover="${p.id}">Generate Handover Link</button>`:''}${canManageProject(p)?'<button class="glass-button" data-action="edit-project">Edit & assign</button>':''}${canManageProject(p)?`<button class="secondary-button" data-action="archive-project">${p.archived?'Restore':'Archive'}</button>`:''}${isMainOwner()&&disposableProject(p)?'<button class="danger-button" data-action="delete-project">Delete</button>':''}<button class="dark-button" data-action="close-project-detail">Close</button></div></div><nav class="project-tabs"><button class="${state.activeProjectTab==='overview'?'active':''}" data-project-tab="overview">Overview</button>${clientMode?'':`<button class="${state.activeProjectTab==='tasks'?'active':''}" data-project-tab="tasks">Tasks <span>${ts.length}</span></button>`}<button class="${state.activeProjectTab==='moodboard'?'active':''}" data-project-tab="moodboard">Creative <span>${boards.length}</span></button><button class="${state.activeProjectTab==='commercial'?'active':''}" data-project-tab="commercial">Money</button><button class="${state.activeProjectTab==='notes'?'active':''}" data-project-tab="notes">Notes</button></nav><div id="project-tab-body">${state.activeProjectTab==='tasks'?projectTasksTab(p):state.activeProjectTab==='moodboard'?projectMoodboardTab(p):state.activeProjectTab==='commercial'?projectCommercialTab(p):state.activeProjectTab==='notes'?projectNotesTab(p):projectOverviewTab(p,ts,contract,invs,received)}</div></div></div>`;}
function projectOverviewTab(p,ts,contract,invs,received){const clientMode=effectiveRole()==='client',done=ts.filter(t=>['done','approved'].includes(t.status)).length,progress=clientMode?Number(p.progress||0):(ts.length?Math.round(done/ts.length*100):Number(p.progress||0));return `<div class="project-tab-content"><div class="project-summary-grid"><article><span>Progress</span><strong>${Math.max(0,Math.min(100,Math.round(progress)))}%</strong><small>${clientMode?esc(p.nextAction||'Project is in progress'):`${done}/${ts.length} tasks complete`}</small></article><article><span>Agreed value</span><strong>${fmt(projectValue(p),p.currency||'NGN')}</strong><small>${commercialLabel(p.commercialRoute)}</small></article><article><span>${clientMode?'Paid':'Received'}</span><strong>${fmt(received,p.currency||'NGN')}</strong><small>${invs.length} invoice(s)</small></article><article><span>Agreement</span><strong>${contract?esc(contract.status||'available'):'None'}</strong><small>${contract?esc(contract.title||'Project agreement'):'No agreement yet'}</small></article></div>${clientMode?`<div class="panel"><div class="panel-head"><div><span class="eyebrow">Current stage</span><h3>${esc(p.nextAction||'Work in progress')}</h3></div></div><p class="muted-copy">Internal tasks and staff notes stay inside the studio workspace. Reviews, billing, agreements and delivery items appear here when they are deliberately shared with you.</p></div>`:`<div class="panel"><div class="panel-head"><div><span class="eyebrow">Next actions</span><h3>Production</h3></div></div>${taskList(ts.slice(0,8),false)}${canManageProject(p)?'<button class="secondary-button" data-action="add-task">+ Add task</button>':''}</div>`}</div>`;}
function projectNotesTab(p){return `<div class="project-tab-content"><h3>Notes</h3><form id="project-notes-form" class="stack-form" data-project-id="${p.id}"><label>Feedback, revisions and decisions<textarea name="internalNotes" rows="10" ${canManageProject(p)?'':'readonly'}>${esc(state.noteDrafts[p.id]??p.internalNotes??'')}</textarea></label>${canManageProject(p)?'<button type="submit" class="primary-button">Save notes</button>':''}</form></div>`;}
function projectTasksTab(p){return `<div class="project-tab-content"><div class="panel-head"><div><span class="eyebrow">Production</span><h3>Tasks</h3></div>${canManageProject(p)?'<button class="primary-button compact" data-action="add-task">+ Task</button>':''}</div>${taskList(tasksFor(p.id),effectiveRole()==='worker')}</div>`;}
function taskList(rows,workerMode){const visible=rows.filter(t=>state.showArchivedTasks||!t.archived);return visible.length?`<div class="task-list">${visible.map(t=>{const p=projectById(t.projectId),manager=canManageProject(p),assigned=t.assigneeIds?.includes(state.authUser?.uid),canOpen=!t.archived&&(manager||assigned);return `<div class="task-row ${t.status==='blocked'?'task-blocked':''} ${t.archived?'archived-card':''}"><button class="task-check ${['done','approved'].includes(t.status)?'done':''}" data-task-toggle="${t.id}" ${!canOpen?'disabled':''}>${['done','approved'].includes(t.status)?'✓':''}</button><div><strong>${esc(t.title)}</strong><small>${t.archived?'Archived · ':''}${esc((t.status||'not-started').replaceAll('-',' '))}${t.deadline?` · Due ${dateLabel(t.deadline)}`:''}${t.blockedReason?` · Blocked: ${esc(t.blockedReason)}`:''}</small><div class="task-assignees">${(t.assigneeIds||[]).length?(t.assigneeIds||[]).map(id=>`<span>${esc(personName(id))}</span>`).join(''):'<span>Unassigned</span>'}</div></div><div class="task-actions">${canOpen?`<button data-edit-task="${t.id}">${manager?'Edit':'Update'}</button>`:''}${manager?`<button data-archive-task="${t.id}">${t.archived?'Restore':'Archive'}</button>${!t.archived?`<button class="danger" data-delete-task="${t.id}">Delete</button>`:''}`:''}</div></div>`;}).join('')}</div>`:'<div class="empty-state">No tasks yet.</div>';}
function projectMoodboardTab(p){const boards=moodboardsFor(p.id),clientMode=effectiveRole()==='client';return `<div class="project-tab-content"><div class="panel-head"><div><span class="eyebrow">${clientMode?'Shared direction':'Creative workspace'}</span><h3>Creative</h3><p>${clientMode?'Visual direction and references shared with you by the studio appear here.':'References, files and visual direction.'}</p></div>${canUseCreativeProject(p)?'<button class="primary-button compact" data-action="create-moodboard">+ Moodboard</button>':''}</div>${boards.length?boards.map(m=>moodboardCard(m)).join(''):`<div class="empty-state large"><h3>${clientMode?'No moodboard has been shared yet.':'No moodboard yet.'}</h3><p>${clientMode?'When the studio shares a direction board for this project, it will appear here.':'Create a board for visual research, references, notes and direction. Images can be linked from Drive or the web while Firestore stores board structure.'}</p></div>`}</div>`;}
function moodboardCard(m){const items=moodItems(m.id),editable=canUseCreativeProject(projectById(m.projectId));return `<article class="moodboard-card"><div class="mood-head"><div><h3>${esc(m.title||'Moodboard')}</h3><p>${esc(m.description||'')}</p></div><div class="button-row"><button data-print-moodboard="${m.id}">Print / PDF</button>${editable?`<button data-edit-moodboard="${m.id}">Edit board</button><button data-add-mood-item="${m.id}">+ Reference</button><button class="danger" data-delete-moodboard="${m.id}">Delete</button>`:''}</div></div><div class="mood-grid">${items.length?items.map((i,index)=>`<figure><div class="mood-image">${i.imageUrl?`<img src="${esc(i.imageUrl)}" alt="${esc(i.caption||'Reference')}" loading="lazy">`:'<span>Reference</span>'}</div><figcaption><strong>${esc(i.caption||'Untitled reference')}</strong><small>${esc(i.note||'')}</small>${i.sourceUrl?`<a href="${esc(i.sourceUrl)}" target="_blank" rel="noopener">Source</a>`:''}${editable?`<div class="mini-actions"><button data-move-mood-item="${i.id}" data-direction="up" ${index===0?'disabled':''}>↑</button><button data-move-mood-item="${i.id}" data-direction="down" ${index===items.length-1?'disabled':''}>↓</button><button data-edit-mood-item="${i.id}">Edit</button><button class="danger" data-delete-mood-item="${i.id}">Remove</button></div>`:''}</figcaption></figure>`).join(''):'<div class="empty-state">Add research images or Drive links.</div>'}</div></article>`;}
function projectCommercialTab(p){const clientMode=effectiveRole()==='client',c=contractFor(p.id),invs=invoicesFor(p.id),payments=state.workspace.payments.filter(x=>x.projectId===p.id),verified=payments.filter(x=>x.status==='verified').reduce((sum,x)=>sum+Number(x.amount||0),0),canDraft=canDraftProjectCommercial(p);return `<div class="project-tab-content"><div class="commercial-summary"><div><span>Commercial route</span><strong>${commercialLabel(p.commercialRoute)}</strong></div><div><span>Agreed / contract value</span><strong>${fmt(projectValue(p),p.currency||'NGN')}</strong></div><div><span>${clientMode?'Verified paid':'Verified received'}</span><strong>${fmt(verified,p.currency||'NGN')}</strong></div></div><div class="two-panels"><section class="panel"><div class="panel-head"><div><span class="eyebrow">Agreement</span><h3>${c?esc(c.title||'Project agreement'):(clientMode?'No agreement shared yet':'No contract attached')}</h3></div>${canDraft&&(!c||c.status==='draft')?`<button data-action="${c?'edit-contract':'create-contract'}">${c?'Edit draft':'Create contract'}</button>`:''}</div>${c?contractSummary(c):`<p class="muted-copy">${clientMode?'Any agreement deliberately shared with you for this project will appear here.':'Small jobs can use lightweight terms. Bigger projects can use milestone contracts or an uploaded signed agreement.'}</p>`}${c&&c.status!=='draft'?`<div class="info-box">${clientMode?'This is the shared agreement record for this project.':'This agreement is finalized history. Revise the commercial agreement by creating a new draft rather than rewriting this record.'}</div>`:''}</section><section class="panel"><div class="panel-head"><div><span class="eyebrow">Billing</span><h3>Invoices & payments</h3></div>${canDraft?'<button data-action="new-invoice">+ Draft invoice</button>':''}</div>${invoiceList(invs)}</section></div></div>`;}
function contractSummary(c){return `<div class="contract-summary"><div><span>Status</span><strong>${esc(c.status||'draft')}</strong></div><div><span>Value</span><strong>${fmt(c.value,c.currency||'NGN')}</strong></div><div><span>Milestones</span><strong>${c.milestones?.length||0}</strong></div>${c.documentUrl?`<a href="${esc(c.documentUrl)}" target="_blank" rel="noopener">Open attached agreement</a>`:''}<div class="button-row"><button data-print-contract="${c.id}">PDF</button><button data-share-contract="${c.id}">Share</button></div></div>`;}
function projectReviewsTab(p){const clientMode=effectiveRole()==='client',previews=state.workspace.previews.filter(x=>x.projectId===p.id&&(!clientMode||x.clientVisible===true)),editable=canUseCreativeProject(p);return `<div class="project-tab-content"><div class="panel-head"><div><span class="eyebrow">Protected review</span><h3>${clientMode?'Your previews':'Client previews'}</h3><p>${clientMode?'Review the protected concepts the studio has released to you. Final production files are delivered separately after approval and any required payment checks.':'Revise previews here instead of creating permanent dead-end records. Watermarks reduce casual reuse but cannot technically prevent device screenshots.'}</p></div>${editable?'<button class="primary-button compact" data-action="new-preview">+ Preview</button>':''}</div>${previews.length?`<div class="preview-grid">${previews.map(v=>`<article><div class="protected-preview large">${v.imageUrl?`<img src="${esc(v.imageUrl)}" alt="Preview">`:logo('mini')}<span>PREVIEW · NOT FINAL · ${esc(p.clientName||'CLIENT')}</span></div><h4>${esc(v.title||'Design preview')}</h4><small>${esc(v.status||'review')}${clientMode?'':' · '+(v.clientVisible===false?'Internal':'Client visible')}</small>${editable?`<div class="card-actions"><button data-edit-preview="${v.id}">Revise</button><button class="danger" data-delete-preview="${v.id}">Delete</button></div>`:''}</article>`).join('')}</div>`:'<div class="empty-state">No review previews have been shared yet.</div>'}</div>`;}
function projectDeliveryTab(p){const clientMode=effectiveRole()==='client';return `<div class="project-tab-content"><section class="release-card"><span class="eyebrow">Release policy</span><h3>${clientMode?'Your final files are released after the project clears its delivery checks.':'Approval does not equal delivery.'}</h3><div class="release-steps"><div><b>1</b><span>${clientMode?'You approve the final design':'Client approves final design'}</span></div><div><b>2</b><span>Required balance is verified</span></div><div><b>3</b><span>Final package passes QA</span></div><div><b>4</b><span>${clientMode?'The studio releases your final files':'Authorized user releases files by Drive/email'}</span></div></div><p>${clientMode?'Delivery links or release instructions will appear when they are ready.':'Owner overrides should always be recorded in the activity trail.'}</p></section></div>`;}

function tasksView(){const role=effectiveRole();let rows=state.workspace.tasks;if(['worker','designer'].includes(role)&&!ownerWorkspace())rows=rows.filter(t=>t.assigneeIds?.includes(state.authUser?.uid));const archived=rows.filter(t=>t.archived).length;return shell(`<div class="page-heading"><div><span class="eyebrow">Work queue</span><h2>${['worker','designer'].includes(role)&&!ownerWorkspace()?'My tasks':'Tasks'}</h2><p>Create, edit, reassign, block, complete, reopen, archive or delete according to project permissions.</p></div><div class="button-row">${archived?`<button class="glass-button" data-action="toggle-archived-tasks">${state.showArchivedTasks?'Hide':'Show'} archived (${archived})</button>`:''}${canOperateProjects()?'<button class="primary-button" data-action="global-add-task">+ Task</button>':''}</div></div><section class="panel">${taskList(rows,true)}</section>`);}
function clientsView(){
  const all=state.workspace.clients||[];
  const manageableArchived=all.filter(c=>c.archived&&canEditClient(c)).length;
  const rows=all.filter(c=>!c.archived||(state.showArchivedClients&&canEditClient(c)));
  const completedProjects=(state.workspace.projects||[]).filter(p=>!p.archived&&isCompletedProject(p));
  return shell(`
    <div class="page-heading">
      <div>
        <span class="eyebrow">CLIENT VAULTS & HANDOVER</span>
        <h2>Client Vaults</h2>
        <p>Manage client relationships and deliver final unwatermarked master assets via dedicated Client Handover Portals.</p>
      </div>
      <div class="button-row">
        ${manageableArchived?`<button class="glass-button" data-action="toggle-archived-clients">${state.showArchivedClients?'Hide':'Show'} archived (${manageableArchived})</button>`:''}
        ${canOperateProjects()?'<button class="primary-button" data-action="add-client">+ Add client</button>':''}
      </div>
    </div>
    <section class="panel">
      <div class="panel-head">
        <div>
          <span class="eyebrow">FINAL ASSET DELIVERY</span>
          <h3>COMPLETED PROJECTS · HANDOVER LINKS</h3>
        </div>
        <span class="count-badge">${completedProjects.length} READY</span>
      </div>
      ${completedProjects.length?`
        <div class="vault-completed-grid">
          ${completedProjects.map(p=>`
            <article class="vault-completed-card">
              <div class="vault-project-info">
                <div class="vault-project-meta">
                  <span class="status-ready">COMPLETED</span>
                  <span>·</span>
                  <span>${esc(p.clientName||'Client')}</span>
                  <span>·</span>
                  <span>${esc(p.assetFormat||'UNWATERMARKED MASTERS')}</span>
                </div>
                <h4 class="vault-project-title">${esc(p.name||'Untitled Project')}</h4>
                <p class="vault-project-sub">${p.finalAssetsUrl?'Direct cloud master link attached':'Add a Google Drive or Firebase Storage final asset URL'}</p>
              </div>
              <div class="vault-completed-actions">
                <button class="secondary-button" data-preview-handover="${p.id}">Preview Portal</button>
                <button class="primary-button" data-generate-handover="${p.id}">Generate Handover Link</button>
              </div>
            </article>
          `).join('')}
        </div>
      `:'<div class="empty-state">Mark a project as Completed to generate a private Client Handover Link.</div>'}
    </section>
    <section class="panel">
      <div class="panel-head">
        <div>
          <span class="eyebrow">RELATIONSHIPS</span>
          <h3>CLIENT DIRECTORY</h3>
        </div>
        <span class="count-badge">${rows.length} ACCOUNTS</span>
      </div>
      ${rows.length?`<div class="client-grid">${rows.map(c=>`<article class="client-card clickable-card ${c.archived?'archived-card':''}" data-open-client="${c.id}"><div class="avatar">${esc((c.name||'C')[0])}</div><div><div class="role-badges">${c.isTest?'<span class="status-chip amber">TEST</span>':''}${c.archived?'<span class="status-chip muted">ARCHIVED</span>':''}</div><h3>${esc(c.name||'Client')}</h3><p>${esc(c.email||'No email')}</p><small>${state.workspace.projects.filter(p=>p.clientId===c.id&&!p.archived).length} project(s)</small></div><span class="card-arrow">›</span></article>`).join('')}</div>`:'<div class="empty-state large">No clients yet.</div>'}
    </section>
  `);
}
function teamView(){const pending=state.workspace.users.filter(u=>u.status==='pending'),directory=state.workspace.users.filter(u=>u.status!=='pending');return shell(`<div class="page-heading"><div><span class="eyebrow">People & permissions</span><h2>Accounts & Team</h2><p>Approval activates an identity. Roles can be added, removed or promoted later; suspended accounts remain visible so they can be reactivated without Firebase Console.</p></div>${ownerWorkspace()?'<button class="primary-button" data-action="invite-worker">+ Invite person</button>':''}</div>${ownerWorkspace()?`<section class="panel"><div class="panel-head"><div><span class="eyebrow">Approval queue</span><h3>Pending accounts</h3></div><span class="count-badge">${pending.length}</span></div>${pending.length?`<div class="approval-list">${pending.map(pendingUserCard).join('')}</div>`:'<div class="empty-state">No accounts waiting for approval.</div>'}</section>`:''}<section class="panel"><div class="panel-head"><div><span class="eyebrow">Directory</span><h3>Accounts</h3></div></div><div class="worker-grid">${directory.map(accountCard).join('')||'<div class="empty-state">No approved/inactive accounts yet.</div>'}</div></section>`);}
function roleCheckboxes(u,prefix='role'){const current=rolesOf(u);const ownerLock=current.includes('owner')?`<label class="locked-role"><input type="checkbox" checked disabled><input type="hidden" name="${prefix}" value="owner"><span>Owner · protected</span></label>`:'';return `<div class="role-check-grid">${ownerLock}${ROLE_OPTIONS.map(([r,l])=>`<label><input type="checkbox" data-role-box="${u.id}" name="${prefix}" value="${r}" ${current.includes(r)||(u.status==='pending'&&((u.requestedRole==='client'&&r==='client')||(u.requestedRole==='worker'&&r==='designer')))?'checked':''}> <span>${l}</span></label>`).join('')}</div>`;}
function pendingUserCard(u){return `<article class="approval-card"><div class="avatar">${esc((u.displayName||'U')[0])}</div><div><strong>${esc(u.displayName||u.email||'New account')}</strong><small>${esc(u.email||'')} · requested ${esc(u.requestedRole||'access')}</small></div><div class="approval-actions wide"><span class="field-caption">Grant one or more roles</span>${roleCheckboxes(u)}<label class="client-link-field">Client record (only used when Client role is granted)<select data-client-link="${u.id}"><option value="">Auto-link/create from email</option>${state.workspace.clients.map(c=>`<option value="${c.id}">${esc(c.name)} · ${esc(c.email||'no email')}</option>`).join('')}</select></label><button class="primary-button compact" data-approve-user="${u.id}">Approve account</button><button class="text-button danger" data-reject-user="${u.id}">Reject</button></div></article>`;}
function accountCard(u){const rs=rolesOf(u),worker=rs.some(isWorkerRole),adminActions=ownerWorkspace()?`<button data-manage-account="${u.id}">Manage account</button>`:'';return `<article class="worker-card account-card ${u.status!=='active'?'archived-card':''}"><div class="worker-photo">${u.profilePhotoUrl?`<img src="${esc(u.profilePhotoUrl)}" alt="${esc(u.displayName||'Account')}">`:`<span>${esc((u.displayName||'U')[0])}</span>`}</div><div><div class="role-badges"><span class="status-chip ${u.status==='active'?'mint':'amber'}">${esc(u.status||'active')}</span>${rs.map(r=>`<span class="status-chip mint">${esc(roleLabel(r))}</span>`).join('')}</div><h3>${esc(u.displayName||'Account')}</h3><p>${esc(u.email||'')}</p><small>${u.clientId?'Client portal linked':`Identity ${u.id.slice(0,8)}`}${u.title?` · ${esc(u.title)}`:''}</small></div><div class="card-actions vertical">${adminActions}${worker?`<button data-worker-card="${u.id}">Worker card</button>`:''}</div></article>`;}
function clientBillingView(){const inv=clientInvoices(),payments=clientPayments(),outstanding=inv.reduce((s,i)=>s+Number(i.balance||0),0),paid=payments.filter(p=>p.status==='verified').reduce((s,p)=>s+Number(p.amount||0),0);return shell(`<div class="page-heading"><div><span class="eyebrow">Billing</span><h2>Your invoices</h2><p>Only invoices that Wiscode Studio has issued to your linked client profile appear here. Internal drafts are never shown.</p></div></div><div class="metrics">${metric('Outstanding',fmt(outstanding),'Issued balance')}${metric('Verified paid',fmt(paid),'Confirmed payments')}${metric('Invoices',inv.length,'Client-visible')}</div><section class="panel">${invoiceList(inv)}</section>`);}
function expenseList(rows){
  const visible=(rows||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return visible.length?`<div class="expense-list">${visible.map(x=>{const p=projectById(x.projectId),draft=(x.status||'draft')==='draft',voided=x.status==='void';return `<article class="expense-card ${voided?'archived-card':''}"><div><div class="role-badges"><span class="status-chip ${draft?'muted':voided?'muted':'mint'}">${esc(x.status||'draft')}</span>${p?`<span class="status-chip muted">${esc(p.name)}</span>`:''}</div><h4>${esc(x.item||'Expense')}</h4><p>${esc(x.vendor||'No vendor')}${x.date?` · ${esc(x.date)}`:''}</p><small>${esc(x.method||'')} ${x.reference?`· Ref ${esc(x.reference)}`:''}${x.voidReason?` · Void: ${esc(x.voidReason)}`:''}</small></div><strong>${fmt(x.amount,x.currency||'NGN')}</strong>${canVerifyPayments()?`<div class="card-actions">${draft?`<button data-edit-expense="${x.id}">Edit</button><button data-record-expense="${x.id}">Record</button><button class="danger" data-delete-expense="${x.id}">Delete draft</button>`:!voided?`<button class="danger" data-void-expense="${x.id}">Void</button>`:''}</div>`:''}</article>`;}).join('')}</div>`:`<div class="empty-state">No expenses recorded.</div>`;
}
function financeView(){
  const inv=state.workspace.invoices||[],payments=state.workspace.payments||[],expenses=state.workspace.expenses||[];
  const pending=payments.filter(p=>p.status==='pending_verification');
  const contracted=(state.workspace.projects||[]).filter(p=>!p.archived).reduce((s,p)=>s+projectValue(p),0);
  const issued=inv.filter(isReceivableInvoice),drafts=inv.filter(i=>i.status==='draft');
  const invoiced=issued.reduce((s,i)=>s+Number(i.amount||0),0);
  const verified=payments.filter(p=>p.status==='verified').reduce((s,p)=>s+Number(p.amount||0),0);
  const outstanding=issued.reduce((s,i)=>s+Number(i.balance||0),0);
  const recordedExpenses=expenses.filter(x=>x.status==='recorded').reduce((s,x)=>s+Number(x.amount||0),0);
  return shell(`<div class="page-heading"><div><span class="eyebrow">Commercial control</span><h2>Finance</h2><p>One financial source of truth: agreed project value, issued receivables, verified payments and recorded expenses. Drafts stay private and editable.</p></div><div class="button-row"><select data-finance-period><option value="month" ${state.financePeriod==='month'?'selected':''}>This month</option><option value="quarter" ${state.financePeriod==='quarter'?'selected':''}>This quarter</option><option value="year" ${state.financePeriod==='year'?'selected':''}>This year</option><option value="all" ${state.financePeriod==='all'?'selected':''}>All time</option></select><button class="secondary-button" data-route="contracts">Contracts</button><button class="glass-button" data-action="finance-report">Report / PDF</button><button class="glass-button" data-action="finance-csv">Export CSV</button>${canDraftCommercial()?'<button class="primary-button liquid-action" data-action="new-invoice">+ Draft invoice</button>':''}${canVerifyPayments()?'<button class="secondary-button" data-action="new-expense">+ Expense</button>':''}</div></div><div class="metrics">${metric('Contracted / agreed',fmt(contracted),'Project value')}${metric('Issued invoices',fmt(invoiced),'Receivable source')}${metric('Outstanding',fmt(outstanding),'Issued balances')}${metric('Recorded expenses',fmt(recordedExpenses),'Voids excluded')}</div>${canVerifyPayments()?`<section class="panel"><div class="panel-head"><div><span class="eyebrow">Verification queue</span><h3>Payments waiting for confirmation</h3></div><span class="count-badge">${pending.length}</span></div>${pending.length?`<div class="payment-list">${pending.map(paymentCard).join('')}</div>`:'<div class="empty-state">No payments waiting for verification.</div>'}</section>`:''}<section class="panel"><div class="panel-head"><div><span class="eyebrow">Invoices</span><h3>Drafts & receivables</h3></div><span class="count-badge">${drafts.length} draft</span></div>${invoiceList(inv)}</section>${canVerifyPayments()?`<section class="panel"><div class="panel-head"><div><span class="eyebrow">Studio spending</span><h3>Expenses</h3><p>Draft expenses can be corrected. Recorded expenses remain history and are voided rather than silently erased.</p></div><button data-action="new-expense">+ Expense</button></div>${expenseList(expenses)}</section>`:''}<div class="metrics secondary-metrics">${metric('Verified received',fmt(verified),'Confirmed funds')}${metric('Payments pending',pending.length,'Awaiting verification')}${metric('Private invoice drafts',drafts.length,'Not receivable')}${metric('Net after recorded expenses',fmt(verified-recordedExpenses),'Operational view')}</div>`);
}
function paymentCard(p){const inv=state.workspace.invoices.find(i=>i.id===p.invoiceId);return `<article class="payment-card"><div><strong>${fmt(p.amount,p.currency||'NGN')}</strong><small>${esc(p.method||'bank transfer')} · ${esc(p.reference||'No reference')}</small></div><div><span>${inv?esc(inv.invoiceNo):'Project payment'}</span><small>${dateLabel(p.createdAt)}</small></div>${canVerifyPayments()?`<button class="primary-button compact" data-verify-payment="${p.id}">Verify payment</button>`:'<span class="status-chip amber">Awaiting finance</span>'}</article>`;}
function invoiceList(rows){return rows.length?`<div class="invoice-table"><div class="invoice-head"><span>Invoice</span><span>Client</span><span>Total</span><span>Balance</span><span>Status</span><span>Actions</span></div>${rows.map(i=>{const p=projectById(i.projectId),draft=i.status==='draft',receivable=isReceivableInvoice(i),canDraft=canDraftProjectCommercial(p),finalizer=canFinalizeCommercial(),paid=Number(i.paidAmount||0)>0||['paid','partially_paid'].includes(i.status),pending=state.workspace.payments.some(x=>x.invoiceId===i.id&&x.status==='pending_verification'),itemCount=Array.isArray(i.lineItems)?i.lineItems.length:0;let actions='';if(draft)actions=`<div class="invoice-actions">${canDraft?`<button data-edit-invoice="${i.id}">Edit</button>`:''}${finalizer?`<button data-issue-invoice="${i.id}">Issue</button><button class="danger" data-delete-draft-invoice="${i.id}">Delete draft</button>`:''}</div>`;else if(['void','superseded','cancelled'].includes(i.status))actions='<span class="history-label">Historical</span>';else{const commercial=finalizer&&!paid?`<button data-revise-invoice="${i.id}">Revise</button><button class="danger" data-void-invoice="${i.id}">Void</button>`:'';const docs=`<button data-print-invoice="${i.id}">PDF</button><button data-share-invoice="${i.id}">Share</button>${paid?`<button class="receipt-action-btn" data-receipt-invoice="${i.id}">Receipt & Share</button>`:''}`;const payment=i.status==='paid'?'<span class="history-label">Paid in full</span>':pending?'<span class="history-label">Payment awaiting verification</span>':`<button data-submit-payment="${i.id}">Record payment</button>`;actions=`<div class="invoice-actions">${commercial}${payment}${docs}</div>`;}return `<div class="invoice-row"><span data-label="Invoice"><strong>${esc(i.invoiceNo||'Invoice')}</strong><small>${draft?(i.revisesInvoiceId?'Revision draft · not sent':'Draft · not sent'):dateLabel(i.issuedAt||i.createdAt)}${itemCount?` · ${itemCount} item${itemCount===1?'':'s'}`:''}${i.receiptSentAt?' · Shared with client':''}</small></span><span data-label="Client">${esc(i.clientName||'Client')}</span><span data-label="Total">${fmt(i.amount,i.currency||'NGN')}</span><span data-label="Balance">${fmt(receivable?i.balance:0,i.currency||'NGN')}</span><span data-label="Status" class="status-chip ${i.status==='paid'?'mint':draft?'muted':['void','superseded'].includes(i.status)?'muted':'amber'}">${esc((i.status||'draft').replaceAll('_',' '))}</span><span data-label="Actions">${actions}</span></div>`;}).join('')}</div>`:'<div class="empty-state">No invoices yet.</div>';}
function servicesView(){const cats=currentCategories(),rows=currentServices();const workflows=state.workspace.standards?.length?state.workspace.standards:Object.values(workflowTemplates);return shell(`<div class="page-heading"><div><span class="eyebrow">Service catalogue & standards</span><h2>Services & Workflows</h2><p>Create, edit, duplicate, archive and safely delete configurable studio services and workflow standards.</p></div>${state.servicesTab==='services'?`<div class="button-row"><button class="glass-button" data-action="add-category">+ Category</button><button class="glass-button" data-action="service-list">Create service list</button><button class="primary-button" data-action="add-service">+ Service</button></div>`:`<button class="primary-button" data-action="add-workflow">+ Workflow</button>`}</div><div class="template-tabs"><button class="${state.servicesTab==='services'?'active':''}" data-services-tab="services">Services & Pricing</button><button class="${state.servicesTab==='workflows'?'active':''}" data-services-tab="workflows">Workflow Standards</button></div>${state.servicesTab==='services'?`<div class="category-admin-strip">${cats.map(c=>`<div><button class="${state.serviceFilter===c.id?'active':''}" data-service-filter="${c.id}">${esc(c.name)}</button>${state.workspace.categories.length?`<button class="tiny-action" data-edit-category="${c.id}">Edit</button><button class="tiny-action danger" data-delete-category="${c.id}">×</button>`:''}</div>`).join('')}<button class="${state.serviceFilter==='all'?'active':''}" data-service-filter="all">All</button></div><div class="service-admin-grid">${rows.filter(s=>state.serviceFilter==='all'||s.categoryId===state.serviceFilter).map(serviceAdminCard).join('')||'<div class="empty-state large">No services in this category.</div>'}</div>`:`<div class="workflow-grid">${workflows.map(workflowCard).join('')}</div>`}`);}
function workflowCard(w){const steps=(w.steps||[]).map(x=>Array.isArray(x)?{label:x[1]}:x);return `<article class="workflow-card ${w.active===false?'archived-card':''}"><span class="status-chip ${w.active===false?'muted':'mint'}">${w.active===false?'Archived':'Standard process'}</span><h3>${esc(w.name||w.id||'Workflow')}</h3><p>${steps.length} step${steps.length===1?'':'s'}</p><ol>${steps.slice(0,5).map(x=>`<li>${esc(x.label||'Step')}</li>`).join('')}${steps.length>5?`<li>+ ${steps.length-5} more</li>`:''}</ol><div class="card-actions"><button data-edit-workflow="${esc(w.id)}">Edit</button><button data-archive-workflow="${esc(w.id)}">${w.active===false?'Restore':'Archive'}</button>${state.workspace.standards?.length?`<button class="danger" data-delete-workflow="${esc(w.id)}">Delete</button>`:''}</div></article>`;}
function currentCategories(){return state.workspace.categories.length?state.workspace.categories:starterCategories;}
function currentServices(){return state.workspace.services.length?state.workspace.services:starterServices;}
function categoryName(id){return currentCategories().find(c=>c.id===id)?.name||'Custom';}
function priceLabel(s){if(s.pricingMode==='custom')return'Custom quote';if(s.pricingMode==='starting')return`From ${fmt(s.startingPrice||s.price||0)}`;if(s.pricingMode==='per_unit')return`${fmt(s.price||0)} / unit`;return fmt(s.price||0);}
function serviceAdminCard(s){return `<article class="service-admin-card ${s.active===false?'archived-card':''}"><div class="service-admin-top"><span class="service-category">${esc(categoryName(s.categoryId))}</span><span class="status-chip ${s.active===false?'muted':s.published?'mint':'muted'}">${s.active===false?'Archived':s.published?'Public':'Private'}</span></div><h3>${esc(s.name||'Service')}</h3><p>${esc(s.description||'')}</p><div class="service-price"><strong>${priceLabel(s)}</strong><small>${esc(s.workflowTemplateId||'custom workflow')}</small></div><div class="card-actions"><button data-edit-service="${s.id}">Edit</button><button data-duplicate-service="${s.id}">Duplicate</button><button data-archive-service="${s.id}">${s.active===false?'Restore':'Archive'}</button>${state.workspace.services.length?`<button class="danger" data-delete-service="${s.id}">Delete</button>`:''}</div></article>`;}
function packagesView(){const all=state.workspace.packages.length?state.workspace.packages:starterPackages,rows=all.filter(p=>state.showArchivedPackages&&state.workspace.packages.length?true:!p.archived),archived=state.workspace.packages.filter(p=>p.archived).length;return shell(`<div class="page-heading"><div><span class="eyebrow">Reusable quoting</span><h2>Package Templates</h2><p>Templates are reusable combinations. They are optional tools — projects do not depend on them.</p></div><div class="button-row">${archived?`<button class="glass-button" data-action="toggle-archived-packages">${state.showArchivedPackages?'Hide':'Show'} archived (${archived})</button>`:''}<button class="primary-button" data-action="new-package">+ Create template</button></div></div><div class="template-tabs"><button class="active">Templates</button><button data-action="custom-package">Build custom</button></div><div class="package-grid">${rows.map(packageCard).join('')||'<div class="empty-state large">No templates yet. Create one from any services.</div>'}</div>`);}
function packageCard(p){const ss=currentServices().filter(s=>p.serviceIds?.includes(s.id)),calculated=ss.reduce((sum,s)=>sum+Number(s.price||s.startingPrice||0),0);return `<article class="package-card ${p.archived?'archived-card':''}"><div><div class="role-badges">${p.archived?'<span class="status-chip muted">Archived</span>':''}<span class="status-chip ${p.published?'mint':'muted'}">${p.published?'Published':'Private'}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.description||'')}</p></div><div class="package-services">${ss.map(s=>`<span>${esc(s.name)}</span>`).join('')||'<span>No services selected</span>'}</div><div class="package-foot"><strong>${p.pricingMode==='custom'?fmt(p.customPrice||0):fmt(calculated)}</strong><div class="card-actions"><button data-edit-package="${p.id}">Edit</button><button data-duplicate-package="${p.id}">Duplicate</button>${state.workspace.packages.length?`<button data-archive-package="${p.id}">${p.archived?'Restore':'Archive'}</button>${!p.archived?`<button class="danger" data-delete-package="${p.id}">Delete</button>`:''}`:''}</div></div></article>`;}
function contractsView(){
  const allowed=new Set(projects().map(p=>p.id));
  const all=state.workspace.contracts.filter(c=>(ownerWorkspace()||effectiveRole()==='finance'||allowed.has(c.projectId))&&(effectiveRole()!=='client'||c.clientVisible===true));
  const archivedCount=all.filter(c=>c.archived).length;
  const rows=all.filter(c=>state.showArchivedContracts||!c.archived);
  const canCreate=canFinalizeCommercial()||projects().some(canManageProject);
  return shell(`<div class="page-heading"><div><span class="eyebrow">Agreements</span><h2>Contracts</h2><p>Drafts are editable. Sent, accepted and signed agreements become historical records: archive/void them or create a new draft instead of silently rewriting history.</p></div><div class="button-row"><button class="secondary-button" data-route="finance">← Finance</button>${archivedCount?`<button class="glass-button" data-action="toggle-archived-contracts">${state.showArchivedContracts?'Hide':'Show'} archived (${archivedCount})</button>`:''}${canCreate?'<button class="primary-button liquid-action" data-action="global-contract">+ Contract</button>':''}</div></div>${rows.length?`<div class="contract-grid">${rows.map(c=>{const p=projectById(c.projectId),draft=c.status==='draft',draftAccess=canDraftProjectCommercial(p),finalizer=canFinalizeCommercial();let controls='';if(c.archived&&(draftAccess||finalizer))controls=`<div class="card-actions"><button data-archive-contract="${c.id}">Restore</button></div>`;else if(draft&&draftAccess)controls=`<div class="card-actions"><button data-edit-contract-global="${c.id}">Edit draft</button><button data-archive-contract="${c.id}">Archive</button><button class="danger" data-delete-contract="${c.id}">Delete draft</button></div>`;else if(!draft&&finalizer&&c.status!=='void')controls=`<div class="card-actions"><button data-archive-contract="${c.id}">Archive</button><button class="danger" data-void-contract="${c.id}">Void</button></div>`;return `<article class="${c.archived?'archived-card':''}"><div class="role-badges">${c.archived?'<span class="status-chip muted">Archived</span>':''}<span class="status-chip ${['accepted','signed'].includes(c.status)?'mint':draft?'muted':c.status==='void'?'muted':'amber'}">${esc(c.status||'draft')}</span></div><h3>${esc(c.title||'Project agreement')}</h3><p>${esc(p?.name||'Unlinked')}</p><strong>${fmt(c.value,c.currency||'NGN')}</strong><small>${c.milestones?.length||0} milestone(s)</small>${c.documentUrl?`<a href="${esc(c.documentUrl)}" target="_blank" rel="noopener">Open attached document</a>`:''}<div class="card-actions"><button data-print-contract="${c.id}">PDF</button><button data-share-contract="${c.id}">Share</button></div>${controls}</article>`;}).join('')}</div>`:'<div class="empty-state large">No contracts yet.</div>'}`);
}
function portfolioView(){const rows=state.workspace.portfolio;return shell(`<div class="page-heading"><div><span class="eyebrow">Work history</span><h2>${effectiveRole()==='worker'?'My Portfolio':'Past Work'}</h2><p>Closed projects can feed a private portfolio for the company and the workers who contributed.</p></div></div>${rows.length?`<div class="portfolio-grid">${rows.map(x=>`<article><div class="portfolio-image">${x.coverUrl?`<img src="${esc(x.coverUrl)}" alt="">`:logo('mini')}</div><h3>${esc(x.title||'Past project')}</h3><p>${esc(x.clientName||'')}</p><small>${esc(x.visibility||'private')}</small></article>`).join('')}</div>`:'<div class="empty-state large">Completed work will appear here when intentionally added to portfolio history.</div>'}`);}
function reviewsView(){const allowed=new Set(projects().map(p=>p.id));const visible=state.workspace.previews.filter(v=>(effectiveRole()!=='client'||allowed.has(v.projectId))&&(effectiveRole()!=='client'||v.clientVisible===true));return shell(`<div class="page-heading"><div><span class="eyebrow">Approvals</span><h2>Reviews</h2><p>Only previews deliberately released to your account appear here.</p></div></div><div class="preview-grid">${visible.length?visible.map(v=>`<article><div class="protected-preview large">${v.imageUrl?`<img src="${esc(v.imageUrl)}" alt="Preview">`:logo('mini')}<span>PROTECTED PREVIEW · NOT FINAL</span></div><h3>${esc(v.title||'Preview')}</h3></article>`).join(''):'<div class="empty-state">No previews waiting.</div>'}</div>`);}
function settingsView(){const testProjects=state.workspace.projects.filter(p=>p.isTest===true).length,testClients=state.workspace.clients.filter(c=>c.isTest===true).length;return shell(`<div class="page-heading"><div><span class="eyebrow">Account & studio</span><h2>Settings</h2><p>Profile, company identity, legal details, integrations and owner administration.</p></div></div><div class="settings-grid">${ownerWorkspace()?`<section class="panel"><h3>Studio administration</h3><div class="button-row"><button data-route="team">Team & permissions</button><button data-route="services">Services & pricing</button></div></section>`:''}<section class="panel"><span class="eyebrow">My profile</span><h3>${esc(state.profile?.displayName||'User')}</h3><form id="profile-form" class="stack-form"><div class="profile-photo-editor"><div class="profile-photo-preview" id="profile-photo-preview">${state.profile?.profilePhotoUrl?`<img src="${esc(state.profile.profilePhotoUrl)}" alt="Profile">`:`<span>${esc((state.profile?.displayName||'U')[0])}</span>`}</div><label class="photo-picker">Choose / replace picture<input type="file" id="profile-photo-file" accept="image/*"></label>${state.profile?.profilePhotoUrl?'<button type="button" class="text-button danger" data-action="remove-profile-photo">Remove picture</button>':''}<small>StudioDesk compresses the image for your profile and updates the avatar immediately.</small></div><label>Display name<input name="displayName" value="${esc(state.profile?.displayName||'')}"></label><div class="form-grid two"><label>Phone<input name="phone" value="${esc(state.profile?.phone||'')}"></label><label>Company / studio<input name="company" value="${esc(state.profile?.company||'')}"></label></div><label>Or image URL (optional)<input name="profilePhotoUrl" value="${esc(state.profile?.profilePhotoUrl?.startsWith('data:')?'':state.profile?.profilePhotoUrl||'')}" placeholder="https://..."></label><label>Title<input name="title" value="${esc(state.profile?.title||'')}"></label><button class="secondary-button">Save profile</button></form><button class="danger-button" data-action="signout">Sign out</button></section><section class="panel"><span class="eyebrow">Appearance & reminders</span><h3>StudioDesk experience</h3><div class="button-row"><button data-action="theme-light">Light mode</button><button data-action="theme-dark">Dark mode</button><button class="secondary-button" data-action="enable-notifications">Enable work reminders</button><button class="secondary-button" data-action="test-notification">Test notification</button></div><p class="small-copy">Light mode follows Wiscode's white-dominant 70/25/5 visual system. Browser reminders work while StudioDesk is running; full closed-app push requires the later FCM backend.</p></section>${ownerWorkspace()?`<section class="panel"><span class="eyebrow">Company & legal</span><h3>Wiscode Studio</h3><form id="studio-settings-form" class="stack-form"><label>Brand name<input name="brandName" value="${esc(state.settings?.brandName||'Wiscode Studio')}"></label><label>Registered company<input name="registeredCompanyName" value="${esc(state.settings?.registeredCompanyName||'Wiscode Innovations Limited')}"></label><label>CAC / registration number<input name="registrationNumber" value="${esc(state.settings?.registrationNumber||'')}" placeholder="Add when ready"></label><label>CAC document / Drive URL<input name="cacDocumentUrl" value="${esc(state.settings?.cacDocumentUrl||'')}" placeholder="https://..."></label><label>Default currency<select name="currency"><option>NGN</option><option>USD</option><option>GBP</option></select></label><button class="secondary-button">Save company settings</button></form></section><section class="panel"><span class="eyebrow">Integrations</span><h3>Google Drive</h3><p>Heavy creative files stay outside Firestore. Store Drive links on projects, moodboards, contracts and deliveries.</p><label>Google Drive OAuth Client ID<input value="${esc(state.settings?.driveClientId||'')}" disabled placeholder="Not configured"></label></section>`:''}${isMainOwner()?`<section class="panel danger-zone"><span class="eyebrow">Owner administration</span><h3>Test data cleanup</h3><p>Only records explicitly marked as test data are eligible. Cleanup removes their linked tasks, contracts, invoices, payments, moodboards, previews and activity records.</p><div class="cleanup-counts"><strong>${testProjects}</strong><span>test projects</span><strong>${testClients}</strong><span>test clients</span></div><button class="danger-button" data-action="cleanup-test-data" ${testProjects?'':'disabled'}>Delete marked test data</button></section>`:''}</div>`);}
function routeAllowed(route){if(['portfolio','reviews','packages'].includes(route))return false;const role=effectiveRole();if(['owner','admin'].includes(role))return true;const allowed={finance:['dashboard','finance','contracts','clients','projects','settings'],client:['dashboard','projects','reviews','finance','contracts','settings'],worker:['dashboard','projects','tasks','clients','finance','contracts','portfolio','settings'],designer:['dashboard','projects','tasks','clients','finance','contracts','portfolio','settings'],lead_designer:['dashboard','projects','tasks','clients','finance','contracts','portfolio','settings'],project_manager:['dashboard','projects','tasks','clients','finance','contracts','portfolio','settings']};return (allowed[role]||allowed.worker).includes(route);}
function accessDeniedView(){return shell(`<div class="center-state access-denied"><span class="status-chip amber">Restricted workspace</span><h2>This area is not part of your current role.</h2><p>Switch workspace if your account has another role, or ask an administrator to grant the access you need.</p><button class="secondary-button" data-route="dashboard">Back to home</button></div>`);}

function clientHandoverPortal(projectId){
  document.documentElement.dataset.theme='dark';
  const p=projectById(projectId)||state.handoverProjectData;
  if(state.handoverLoading&&!p){
    return `<div class="handover-portal"><div class="handover-shell"><article class="handover-card"><div class="handover-logo-frame"><img src="./assets/studiodesk-mark.png" alt="Wiscode Studio" /></div><span class="handover-kicker">WISCODE STUDIO · CLIENT VAULT</span><h1 class="handover-project-title">Unlocking Final Assets</h1><p class="handover-thankyou">Preparing your private handover delivery package…</p><div class="loader"><span></span></div></article></div></div>`;
  }
  if(!p){
    return `<div class="handover-portal"><div class="handover-shell"><article class="handover-card"><div class="handover-logo-frame"><img src="./assets/studiodesk-mark.png" alt="Wiscode Studio" /></div><span class="handover-kicker">WISCODE STUDIO · CLIENT VAULT</span><h1 class="handover-project-title">Handover Vault Unavailable</h1><p class="handover-thankyou">This handover link could not be matched to an active delivery record. Please contact Wiscode Studio if you need a fresh delivery link.</p>${BYPASS_AUTH_FOR_UI_PREVIEW?'<button class="handover-return-btn" data-action="exit-handover">← Return to StudioDesk</button>':''}</article></div></div>`;
  }
  const clientName=p.clientName||'Valued Client';
  const thankYou=p.handoverMessage||`Thank you, ${clientName}, for collaborating with Wiscode Studio. Every unwatermarked final master file for your project has cleared quality assurance and is ready for immediate download.`;
  const downloadHref=String(p.finalAssetsUrl||'').trim();
  const storageLabel=downloadHref.includes('firebasestorage')?'FIREBASE STORAGE DIRECT':'GOOGLE DRIVE MASTER VAULT';
  return `
    <div class="handover-portal">
      <div class="handover-shell">
        <article class="handover-card">
          <div class="handover-logo-frame">
            <img src="./assets/studiodesk-mark.png" alt="Wiscode Studio" />
          </div>
          <span class="handover-kicker">WISCODE STUDIO · FINAL ASSET HANDOVER</span>
          <h1 class="handover-project-title">${esc(p.name||'Final Project Delivery')}</h1>
          <p class="handover-thankyou"><strong>Thank you, ${esc(clientName)}.</strong> ${esc(thankYou)}</p>
          <div class="handover-specs">
            <span>CLIENT: ${esc(clientName)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(p.assetFormat||'UNWATERMARKED MASTER FILES')}</span>
            <span aria-hidden="true">·</span>
            <span class="spec-accent">${storageLabel}</span>
          </div>
          ${downloadHref
            ? `<a class="handover-download-btn" href="${esc(downloadHref)}" target="_blank" rel="noopener noreferrer">Download Final Assets <span aria-hidden="true">↗</span></a>`
            : `<button class="handover-download-btn" type="button" disabled>Final Asset Link Pending</button>`}
          <p class="handover-footnote">Direct link to unwatermarked final production masters · Released by ${esc(state.settings?.brandName||'Wiscode Studio')}</p>
        </article>
        <footer class="handover-footer">
          <span>${esc(state.settings?.registeredCompanyName||'Wiscode Innovations Limited')}</span>
          ${BYPASS_AUTH_FOR_UI_PREVIEW?'<button class="handover-return-btn" type="button" data-action="exit-handover">← Return to StudioDesk</button>':''}
        </footer>
      </div>
      ${toastView()}
    </div>
  `;
}

function fileToBase64(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>{
      const raw=String(reader.result||'');
      const commaIndex=raw.indexOf(',');
      resolve(commaIndex>=0?raw.slice(commaIndex+1):raw);
    };
    reader.onerror=()=>reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function formatFileSize(bytes){
  const n=Number(bytes||0);
  if(!n)return'';
  if(n<1024)return`${n} B`;
  if(n<1024*1024)return`${(n/1024).toFixed(1)} KB`;
  return`${(n/(1024*1024)).toFixed(2)} MB`;
}

function refreshActiveVaultModal(modalType,projectId,clientId=''){
  if(modalType==='client-vault'&&clientId){
    const c=clientById(clientId);
    if(c){openModal(clientDetail(c,projectId));return;}
  }
  const p=projectById(projectId);
  if(p)openModal(handoverLinkModal(p));
}

async function uploadFinalAssetToDrive(projectId,file,{modalType='handover',clientId=''}={}){
  if(!projectId)throw new Error('Select a project before uploading a final asset.');
  if(!file)return;
  state.driveUpload={
    projectId,
    clientId,
    uploading:true,
    fileName:file.name,
    statusText:`Uploading to Drive... (${formatFileSize(file.size)||'preparing'})`,
    error:'',
    lastUrl:'',
  };
  refreshActiveVaultModal(modalType,projectId,clientId);

  try{
    const base64=await fileToBase64(file);
    const mimeType=file.type||'application/octet-stream';
    const response=await fetch(DRIVE_UPLOAD_SCRIPT_URL,{
      method:'POST',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({
        base64,
        fileName:file.name,
        mimeType,
        projectId,
      }),
    });
    if(!response.ok){
      throw new Error(`Google Drive upload failed (HTTP ${response.status}).`);
    }
    const rawText=await response.text();
    let result;
    try{
      result=JSON.parse(rawText);
    }catch{
      throw new Error('Unexpected response from Google Apps Script endpoint.');
    }
    const driveUrl=String(result?.url||result?.fileUrl||result?.driveUrl||'').trim();
    if(!driveUrl){
      throw new Error(result?.error||result?.message||'Apps Script did not return a Drive file URL.');
    }

    state.driveUpload={
      ...state.driveUpload,
      statusText:'Syncing Drive URL to project database...',
    };
    refreshActiveVaultModal(modalType,projectId,clientId);

    const existing=projectById(projectId);
    const ext=(file.name.split('.').pop()||'').toUpperCase();
    const patch={
      finalAssetsUrl:driveUrl,
      driveAssetUrl:driveUrl,
      finalAssetName:file.name,
      finalAssetMimeType:mimeType,
      finalAssetUploadedAt:new Date().toISOString(),
      assetFormat:existing?.assetFormat||(ext?`${ext} · UNWATERMARKED MASTER`:'UNWATERMARKED MASTER FILE'),
    };

    try{
      await syncProjectHandoverAsset(projectId,patch);
    }catch(firestoreErr){
      if(!BYPASS_AUTH_FOR_UI_PREVIEW)throw firestoreErr;
      console.warn('Firestore updateDoc skipped in UI preview bypass mode:',firestoreErr?.message||firestoreErr);
    }

    state.workspace.projects=(state.workspace.projects||[]).map(p=>p.id===projectId?{...p,...patch}:p);
    if(state.handoverProjectData?.id===projectId){
      state.handoverProjectData={...state.handoverProjectData,...patch};
    }

    state.driveUpload={
      projectId,
      clientId,
      uploading:false,
      fileName:file.name,
      statusText:'Uploaded to Google Drive & synced to Client Portal',
      error:'',
      lastUrl:driveUrl,
    };
    refreshActiveVaultModal(modalType,projectId,clientId);
    toast('Final asset uploaded to Google Drive and synced to handover portal.');
  }catch(error){
    const message=error?.message||'Failed to upload file to Google Drive.';
    state.driveUpload={
      projectId,
      clientId,
      uploading:false,
      fileName:file.name,
      statusText:'',
      error:message,
      lastUrl:'',
    };
    refreshActiveVaultModal(modalType,projectId,clientId);
    toast(message,'error');
  }
}

function driveAssetUploaderBlock(p,{modalType='handover',clientId=''}={}){
  if(!p)return '';
  const u=state.driveUpload||{};
  const isCurrent=u.projectId===p.id;
  const isUploading=Boolean(isCurrent&&u.uploading);
  const syncedUrl=String(p.finalAssetsUrl||'').trim();
  const uploadedName=(isCurrent&&u.fileName)||p.finalAssetName||'';
  return `
    <div class="drive-upload-zone ${isUploading?'is-uploading':''}">
      <div class="drive-upload-head">
        <div>
          <span class="eyebrow">AUTOMATED GOOGLE DRIVE UPLOAD</span>
          <p class="drive-upload-copy">Select any final deliverable to encode, upload directly to Wiscode Drive, and auto-sync the unwatermarked URL to this project's Client Handover Portal.</p>
        </div>
        <label class="drive-upload-btn ${isUploading?'is-loading':''}" ${isUploading?'aria-busy="true"':''}>
          <input
            type="file"
            class="drive-upload-input"
            data-drive-upload-project="${esc(p.id)}"
            data-drive-upload-modal="${esc(modalType)}"
            data-drive-upload-client="${esc(clientId)}"
            ${isUploading?'disabled':''}
          />
          ${isUploading
            ? `<span class="drive-spinner" aria-hidden="true"></span><span>Uploading to Drive...</span>`
            : `<span class="drive-upload-icon" aria-hidden="true">↑</span><span>Upload Final Asset</span>`}
        </label>
      </div>
      ${isUploading?`<div class="drive-upload-progress"><span class="drive-spinner small" aria-hidden="true"></span><span>${esc(u.statusText||'Uploading to Drive...')} · <strong>${esc(u.fileName||'')}</strong></span></div>`:''}
      ${isCurrent&&u.error?`<div class="drive-upload-error">${esc(u.error)}</div>`:''}
      ${!isUploading&&syncedUrl?`
        <div class="drive-upload-status">
          <div class="drive-upload-status-meta">
            <span class="drive-status-dot" aria-hidden="true"></span>
            <div>
              <strong>${uploadedName?esc(uploadedName):'Final Asset Linked'}</strong>
              <a href="${esc(syncedUrl)}" target="_blank" rel="noopener noreferrer">${esc(syncedUrl)}</a>
            </div>
          </div>
          <span class="drive-synced-tag">${isCurrent&&u.lastUrl?'SYNCED JUST NOW':'LIVE IN PORTAL'}</span>
        </div>
      `:''}
    </div>
  `;
}

function handoverLinkModal(p){
  const url=handoverUrlFor(p.id);
  const defaultThankYou=p.handoverMessage||`It was a pleasure bringing ${p.name} to life for ${p.clientName||'your team'}. Your complete unwatermarked final production files are unlocked below.`;
  return `${modalHead('CLIENT HANDOVER PORTAL',p.name||'Project Handover','Upload final masters directly to Google Drive or share this private client-facing handover URL.')}
    ${driveAssetUploaderBlock(p,{modalType:'handover'})}
    <div class="handover-link-box">
      <span class="eyebrow">GENERATED CLIENT PORTAL LINK</span>
      <div class="handover-url-row">
        <input type="text" id="handover-generated-url" readonly value="${esc(url)}" />
        <button type="button" class="primary-button compact" data-copy-handover-url="${esc(url)}">Copy Link</button>
      </div>
      <div class="button-row">
        <button type="button" class="secondary-button" data-preview-handover="${p.id}">Open Client Portal Preview ↗</button>
      </div>
    </div>
    <form id="handover-config-form" class="stack-form" data-project-id="${p.id}">
      <label>Unwatermarked Final Assets URL (Google Drive or Firebase Storage)
        <input type="url" name="finalAssetsUrl" required value="${esc(p.finalAssetsUrl||'')}" placeholder="https://drive.google.com/drive/folders/... or https://firebasestorage.googleapis.com/..." />
      </label>
      <label>Deliverable Format Summary
        <input name="assetFormat" value="${esc(p.assetFormat||'SVG · PDF/X-4 · 4K PNG Masters')}" placeholder="e.g. Vector Brand Kit · Print PDFs · Figma" />
      </label>
      <label>Personalized Client Thank-You Message
        <textarea name="handoverMessage" rows="4">${esc(defaultThankYou)}</textarea>
      </label>
      <button type="submit" class="primary-button">Save Handover Settings</button>
    </form>`;
}

function receiptEmailPayload(invoice,payment,{recipientEmail='',recipientPhone='',personalNote=''}={}){
  const p=projectById(invoice.projectId)||state.receiptBundleData?.project||null;
  const client=clientById(invoice.clientId)||null;
  const isReceipt=Boolean(payment)||invoice.status==='paid'||Number(invoice.paidAmount||0)>0;
  const to=String(recipientEmail||invoice.receiptSentTo||client?.email||'').trim();
  const phone=String(recipientPhone||client?.phone||'').trim();
  const cleanedPhone=phone.replace(/\D+/g,'');
  const bd=invoiceBreakdown(invoice,p);
  const currency=invoice.currency||payment?.currency||bd.currency||'NGN';
  const receiptNo=isReceipt?receiptNoFor(invoice,payment):(invoice.invoiceNo||invoice.id);
  const docTitle=isReceipt?'Official Payment Receipt':'Invoice';
  const shareUrl=receiptUrlFor(invoice.id);
  const brand=state.settings?.brandName||'Wiscode Studio';
  const company=state.settings?.registeredCompanyName||'Wiscode Innovations Limited';
  const paidAmt=Number(payment?.amount||invoice.paidAmount||0);
  const balanceDue=Number(invoice.balance??bd.balance??bd.total);
  const method=String(payment?.method||'Bank Transfer').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
  const itemLines=bd.items.map((x,idx)=>`  ${idx+1}. ${x.description} (Qty ${x.qty} × ${fmt(x.unitPrice,currency)}) — ${fmt(x.total,currency)}`).join('\n');
  const subject=`${docTitle} ${receiptNo} — ${p?.name||invoice.milestoneLabel||invoice.invoiceNo} (${brand})`;
  const bodyLines=[
    `Dear ${invoice.clientName||client?.name||'Valued Client'},`,
    '',
    personalNote?personalNote:(isReceipt
      ?`Thank you for your payment. Please find your official verified payment receipt from ${brand} below.`
      :`Please find your itemized invoice summary from ${brand} below.`),
    '',
    isReceipt?`RECEIPT NO.: ${receiptNo}`:`INVOICE NO.: ${invoice.invoiceNo||invoice.id}`,
    isReceipt?`INVOICE REF: ${invoice.invoiceNo||invoice.id}`:null,
    `PROJECT: ${p?.name||invoice.milestoneLabel||'Creative Production'}`,
    isReceipt
      ?`DATE VERIFIED: ${dateLabel(payment?.verifiedAt||payment?.createdAt||invoice.issuedAt)}`
      :`ISSUED: ${dateLabel(invoice.issuedAt||invoice.createdAt)}${invoice.dueDate?` · DUE: ${dateLabel(invoice.dueDate)}`:''}`,
    '',
    'ORDERED ITEMS BREAKDOWN:',
    itemLines,
    '',
    `Subtotal: ${fmt(bd.subtotal,currency)}`,
    bd.discount>0?`Discount: -${fmt(bd.discount,currency)}`:null,
    bd.taxRate>0?`Tax (${bd.taxRate}%): ${fmt(bd.taxAmount,currency)}`:null,
    `Total Amount: ${fmt(bd.total,currency)}`,
    isReceipt?`VERIFIED AMOUNT PAID: ${fmt(paidAmt||bd.total,currency)}`:null,
    `${isReceipt?'Remaining Balance':'Balance Due'}: ${fmt(balanceDue,currency)}`,
    isReceipt?`Payment Method: ${method}${payment?.reference?` · Ref: ${payment.reference}`:''}`:null,
    '',
    `VIEW & DOWNLOAD ONLINE:`,
    shareUrl,
    '',
    `Warm regards,`,
    `${brand}`,
    `${company}`,
  ].filter(line=>line!==null).join('\n');

  const whatsappItemLines=bd.items.map((x,idx)=>`${idx+1}. ${x.description} (${x.qty} × ${fmt(x.unitPrice,currency)}) = ${fmt(x.total,currency)}`).join('\n');
  const whatsappText=[
    `*${brand} — ${docTitle.toUpperCase()}*`,
    `${isReceipt?'Receipt':'Invoice'}: *${receiptNo}*`,
    `Client: ${invoice.clientName||client?.name||'Valued Client'}`,
    `Project: ${p?.name||invoice.milestoneLabel||'Creative Production'}`,
    personalNote?`\n${personalNote}`:null,
    '',
    '*Items:*',
    whatsappItemLines,
    '',
    `Total: *${fmt(bd.total,currency)}*`,
    isReceipt?`Verified Paid: *${fmt(paidAmt||bd.total,currency)}*`:null,
    `${isReceipt?'Remaining Balance':'Balance Due'}: ${fmt(balanceDue,currency)}`,
    '',
    `View & Download Online:`,
    shareUrl,
  ].filter(line=>line!==null).join('\n');

  const gmailHref=`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines)}`;
  const mailtoHref=`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines)}`;
  const whatsappHref=cleanedPhone
    ?`https://wa.me/${cleanedPhone}?text=${encodeURIComponent(whatsappText)}`
    :`https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`;

  return {isReceipt,docTitle,to,phone,cleanedPhone,subject,body:bodyLines,whatsappText,mailtoHref,gmailHref,whatsappHref,receiptNo,shareUrl};
}

function premiumReceiptSheetMarkup(invoice,payment,projectOverride=null){
  const p=projectOverride||projectById(invoice.projectId);
  const client=clientById(invoice.clientId);
  const bd=invoiceBreakdown(invoice,p);
  const isReceipt=Boolean(payment)||invoice.status==='paid'||Number(invoice.paidAmount||0)>0;
  const currency=invoice.currency||payment?.currency||bd.currency||'NGN';
  const docNo=isReceipt?receiptNoFor(invoice,payment):(invoice.invoiceNo||invoice.id);
  const paidAmt=Number(payment?.amount||invoice.paidAmount||0);
  const balanceDue=Number(invoice.balance??bd.balance??bd.total);
  const method=String(payment?.method||'Bank Transfer').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
  const verifiedDate=dateLabel(isReceipt?(payment?.verifiedAt||payment?.createdAt||invoice.issuedAt):(invoice.issuedAt||invoice.createdAt));
  const brand=state.settings?.brandName||'Wiscode Studio';
  const company=state.settings?.registeredCompanyName||'Wiscode Innovations Limited';
  const regNo=state.settings?.registrationNumber||'';
  return `
    <article class="receipt-sheet">
      <div class="receipt-sheet-top">
        <div class="receipt-brand">
          <div class="receipt-logo-box"><img src="./assets/studiodesk-mark.png" alt="${esc(brand)}" /></div>
          <div>
            <span class="receipt-kicker">${esc(brand)} · ${isReceipt?'OFFICIAL RECEIPT':'OFFICIAL INVOICE'}</span>
            <h2 class="receipt-no">${esc(docNo)}</h2>
          </div>
        </div>
        <div class="receipt-verified-badge">
          <span class="receipt-verified-dot" aria-hidden="true"></span>
          <span>${isReceipt?'PAYMENT VERIFIED':'INVOICE ISSUED'}</span>
        </div>
      </div>

      <div class="receipt-meta-grid">
        <div class="receipt-meta-cell">
          <span>BILLED TO</span>
          <strong>${esc(invoice.clientName||client?.name||'Valued Client')}</strong>
          <small>${esc(client?.email||invoice.receiptSentTo||client?.phone||'Client Vault Account')}</small>
        </div>
        <div class="receipt-meta-cell">
          <span>PROJECT</span>
          <strong>${esc(p?.name||invoice.milestoneLabel||'Creative Engagement')}</strong>
          <small>Invoice ${esc(invoice.invoiceNo||invoice.id)}</small>
        </div>
        <div class="receipt-meta-cell">
          <span>${isReceipt?'VERIFIED DATE':'ISSUED DATE'}</span>
          <strong>${esc(verifiedDate)}</strong>
          <small>${isReceipt?`${esc(method)}${payment?.reference?` · ${esc(payment.reference)}`:''}`:(invoice.dueDate?`Due ${esc(dateLabel(invoice.dueDate))}`:'Due as agreed')}</small>
        </div>
      </div>

      <div class="receipt-items-wrap">
        <div class="receipt-section-label">
          <span>ORDERED ITEMS BREAKDOWN</span>
          <span>${bd.items.length} LINE ITEM${bd.items.length===1?'':'S'}</span>
        </div>
        <div class="receipt-items-table">
          <div class="receipt-items-head">
            <span>ITEM / DELIVERABLE</span>
            <span>QTY</span>
            <span>UNIT PRICE</span>
            <span>LINE TOTAL</span>
          </div>
          ${bd.items.map(item=>`
            <div class="receipt-items-row">
              <span class="receipt-item-name">${esc(item.description)}</span>
              <span class="receipt-mono">${item.qty}</span>
              <span class="receipt-mono">${fmt(item.unitPrice,currency)}</span>
              <span class="receipt-mono receipt-item-total">${fmt(item.total,currency)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="receipt-summary-grid">
        <div class="receipt-payment-note">
          <span>${isReceipt?'SETTLEMENT RECORD':'INVOICE NOTES'}</span>
          <p>${esc(invoice.notes||(isReceipt?`Payment confirmed and applied to ${invoice.invoiceNo||'invoice'}. Thank you for partnering with ${brand}.`:`Itemized invoice issued by ${brand}. Please reference ${invoice.invoiceNo||invoice.id} when completing payment.`))}</p>
        </div>
        <div class="receipt-totals-box">
          <div class="receipt-total-line"><span>Subtotal</span><strong class="receipt-mono">${fmt(bd.subtotal,currency)}</strong></div>
          ${bd.discount>0?`<div class="receipt-total-line"><span>Discount</span><strong class="receipt-mono">-${fmt(bd.discount,currency)}</strong></div>`:''}
          ${bd.taxRate>0?`<div class="receipt-total-line"><span>Tax (${bd.taxRate}%)</span><strong class="receipt-mono">${fmt(bd.taxAmount,currency)}</strong></div>`:''}
          <div class="receipt-total-line"><span>Invoice Total</span><strong class="receipt-mono">${fmt(bd.total,currency)}</strong></div>
          ${isReceipt
            ?`<div class="receipt-total-line paid-highlight"><span>Amount Paid</span><strong class="receipt-mono">${fmt(paidAmt||bd.total,currency)}</strong></div>
              <div class="receipt-total-line"><span>Remaining Balance</span><strong class="receipt-mono">${fmt(balanceDue,currency)}</strong></div>`
            :`<div class="receipt-total-line paid-highlight"><span>Balance Due</span><strong class="receipt-mono">${fmt(balanceDue,currency)}</strong></div>`}
        </div>
      </div>

      <div class="receipt-sheet-foot">
        <span>${esc(company)}${regNo?` · RC ${esc(regNo)}`:''}</span>
        <span>${isReceipt?'VERIFIED ELECTRONIC RECEIPT':'OFFICIAL ELECTRONIC INVOICE'} · ${esc(invoice.invoiceNo||invoice.id)}</span>
      </div>
    </article>
  `;
}

function receiptShareModal(invoice,payment){
  const shareData=receiptEmailPayload(invoice,payment);
  const headingKicker=shareData.isReceipt?'OFFICIAL RECEIPT & CLIENT SHARING':'INVOICE & CLIENT SHARING';
  return `${modalHead(headingKicker,shareData.receiptNo,'Review the itemized breakdown and share directly with your client via Gmail, WhatsApp, or a direct link — no email API keys required.')}
    ${premiumReceiptSheetMarkup(invoice,payment)}
    <div class="receipt-email-panel" data-receipt-email-panel="${esc(invoice.id)}">
      <div class="receipt-email-head">
        <div>
          <span class="eyebrow">SHARE WITH CLIENT</span>
          <p class="drive-upload-copy">Opens Gmail compose or WhatsApp in a new tab with the client’s details, itemized list, totals, and share link pre-filled.</p>
        </div>
        ${invoice.receiptSentAt?`<span class="drive-synced-tag">SHARED · ${esc(invoice.receiptSentTo||'CLIENT')}</span>`:''}
      </div>
      <div class="form-grid two">
        <label>Client Email Address
          <input type="email" id="receipt-client-email" value="${esc(shareData.to)}" placeholder="client@company.com" />
        </label>
        <label>Client WhatsApp / Phone Number
          <input type="tel" id="receipt-client-phone" value="${esc(shareData.phone)}" placeholder="+234 800 000 0000" />
        </label>
      </div>
      <div class="form-grid two">
        <label>Shareable Client Link
          <div class="handover-url-row">
            <input type="text" id="receipt-share-url" readonly value="${esc(shareData.shareUrl)}" />
            <button type="button" class="secondary-button compact" data-copy-receipt-url="${esc(shareData.shareUrl)}">Copy Link</button>
          </div>
        </label>
        <label>Optional Personal Note
          <input type="text" id="receipt-email-note" placeholder="${shareData.isReceipt?'Thank you for your prompt payment — here is your receipt.':'Here is your itemized invoice — please let us know if you have any questions.'}" />
        </label>
      </div>
      <div class="receipt-action-bar">
        <a id="receipt-gmail-btn" class="primary-button" href="${esc(shareData.gmailHref)}" target="_blank" rel="noopener noreferrer" data-send-receipt-channel="gmail">Send via Gmail ↗</a>
        <a id="receipt-whatsapp-btn" class="whatsapp-share-btn" href="${esc(shareData.whatsappHref)}" target="_blank" rel="noopener noreferrer" data-send-receipt-channel="whatsapp">Share via WhatsApp ↗</a>
        <a id="receipt-mailto-btn" class="secondary-button" href="${esc(shareData.mailtoHref)}" data-send-receipt-channel="mailto">Mail App Fallback ↗</a>
        <button type="button" class="secondary-button" data-copy-receipt-email="${esc(invoice.id)}">Copy Summary</button>
        <button type="button" class="secondary-button" data-download-receipt-pdf="${esc(invoice.id)}">Download PDF</button>
        <button type="button" class="secondary-button" data-preview-receipt-portal="${esc(invoice.id)}">Preview Shared Page ↗</button>
      </div>
    </div>
  `;
}

function clientReceiptPortal(invoiceId){
  document.documentElement.dataset.theme='dark';
  const localInv=(state.workspace.invoices||[]).find(x=>x.id===invoiceId)||null;
  const inv=localInv||state.receiptBundleData?.invoice||null;
  const pay=localInv?latestVerifiedPaymentFor(localInv):(state.receiptBundleData?.payment||null);
  const proj=localInv?projectById(localInv.projectId):(state.receiptBundleData?.project||null);
  if(state.receiptLoading&&!inv){
    return `<div class="handover-portal receipt-portal"><div class="receipt-portal-shell"><article class="handover-card"><div class="handover-logo-frame"><img src="./assets/studiodesk-mark.png" alt="Wiscode Studio" /></div><span class="handover-kicker">WISCODE STUDIO · OFFICIAL RECEIPT</span><h1 class="handover-project-title">Loading Verified Receipt</h1><p class="handover-thankyou">Retrieving your itemized payment receipt…</p><div class="loader"><span></span></div></article></div></div>`;
  }
  if(!inv){
    return `<div class="handover-portal receipt-portal"><div class="receipt-portal-shell"><article class="handover-card"><div class="handover-logo-frame"><img src="./assets/studiodesk-mark.png" alt="Wiscode Studio" /></div><span class="handover-kicker">WISCODE STUDIO · OFFICIAL RECEIPT</span><h1 class="handover-project-title">Receipt Unavailable</h1><p class="handover-thankyou">This receipt link could not be matched to a verified invoice record. Contact Wiscode Studio if you need a fresh copy.</p>${BYPASS_AUTH_FOR_UI_PREVIEW?'<button class="handover-return-btn" data-action="exit-receipt">← Return to StudioDesk</button>':''}</article></div></div>`;
  }
  return `
    <div class="handover-portal receipt-portal">
      <div class="receipt-portal-shell">
        ${premiumReceiptSheetMarkup(inv,pay,proj)}
        <div class="receipt-portal-actions">
          <button type="button" class="handover-download-btn" data-download-receipt-pdf="${esc(inv.id)}">Download Official PDF Receipt <span aria-hidden="true">↓</span></button>
          <button type="button" class="secondary-button receipt-print-btn" data-action="print-receipt-portal">Print Receipt</button>
        </div>
        <footer class="handover-footer">
          <span>${esc(state.settings?.registeredCompanyName||'Wiscode Innovations Limited')}</span>
          ${BYPASS_AUTH_FOR_UI_PREVIEW?'<button class="handover-return-btn" type="button" data-action="exit-receipt">← Return to StudioDesk</button>':''}
        </footer>
      </div>
      ${toastView()}
    </div>
  `;
}

function renderRoute(){if(state.handoverProjectId)return clientHandoverPortal(state.handoverProjectId);if(state.receiptInvoiceId)return clientReceiptPortal(state.receiptInvoiceId);if(!state.authReady)return loading();if(!state.authUser||state.authUser.isAnonymous){if(state.route==='login')return authView();return publicLanding();}if(!state.profile){if(state.profileLoadError)return shell(`<div class="center-state"><span class="eyebrow">Connection problem</span><h2>StudioDesk database is unavailable.</h2><p>Your login is still recognized, but StudioDesk could not reach Firestore to load your profile. Nothing has been deleted. Check your connection and retry.</p><button data-action="reload-app" class="primary-button">Retry connection</button><button data-action="signout" class="text-button">Sign out</button></div>`);return shell(`<div class="center-state"><h2>Profile not found</h2><p>This login exists in Firebase Authentication but has no StudioDesk user profile yet.</p><button data-action="create-self-profile" class="primary-button">Create pending profile</button><button data-action="signout" class="text-button">Sign out</button></div>`);}if(state.profile.status!=='active'&&!hasActualRole('owner'))return pendingView();if(actualRole()==='client')return shell(`<div class="center-state"><h2>Client access is paused</h2><p>Please contact Wiscode Studio by email or WhatsApp.</p><button data-action="signout" class="secondary-button">Sign out</button></div>`);if(!routeAllowed(state.route))return accessDeniedView();switch(state.route){case'dashboard':return dashboard();case'projects':return projectsView();case'tasks':return tasksView();case'clients':return clientsView();case'team':return teamView();case'finance':return effectiveRole()==='client'?clientBillingView():financeView();case'services':return servicesView();case'packages':return packagesView();case'contracts':return contractsView();case'portfolio':return portfolioView();case'reviews':return reviewsView();case'settings':return settingsView();default:return dashboard();}}
function loading(){return `<div class="loading-stage">${logo('large')}<h1>StudioDesk</h1><p>Opening your workspace…</p><div class="loader"><span></span></div></div>`;}
function render(){
  app.innerHTML=renderRoute();
  bind();
  const chartRoot=$('#task-trends-chart-root');
  if(chartRoot&&typeof mountTaskTrendsChart==='function'){
    mountTaskTrendsChart(chartRoot,{tasks:state.workspace.tasks||[],projects:state.workspace.projects||[]});
  }
  if(!state.handoverProjectId&&!state.receiptInvoiceId&&state.activeProjectId&&!state.modal&&effectiveRole()!=='client'){
    const p=projectById(state.activeProjectId);
    if(p){app.insertAdjacentHTML('beforeend',projectDetail(p));bindModal();}
  }
}

function openModal(html){state.modal=`<div class="modal-layer"><div class="modal-card">${html}</div></div>`;render();}
function closeModal(){if(state.modal){state.modal='';render();return;}state.activeProjectId=null;render();}
function modalHead(kicker,title,copy=''){return `<div class="modal-head"><div><span class="eyebrow">${esc(kicker)}</span><h2>${esc(title)}</h2>${copy?`<p>${esc(copy)}</p>`:''}</div><button class="modal-close">×</button></div>`;}
function newProjectModal(){const clients=state.workspace.clients.filter(c=>!c.archived);return `${modalHead('Project','New project')}<form id="new-project-form" class="stack-form"><label>Project name<input name="name" required></label><label>Client<select name="clientId"><option value="">New client</option>${clients.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>New client name<input name="clientName" placeholder="For a new client only"></label><div class="form-grid two"><label>Deadline<input type="date" name="deadline"></label><label>Agreed amount<input type="number" name="contractValue" min="0" value="0"></label></div><label>Currency<select name="currency"><option>NGN</option><option>USD</option><option>GBP</option></select></label><label>What are we doing?<textarea name="scopeLabel"></textarea></label><input type="hidden" name="type" value="${PROJECT_TYPES[0].id}"><input type="hidden" name="commercialRoute" value="${COMMERCIAL_ROUTES[0].id}"><input type="hidden" name="agreementMode" value="none"><button class="primary-button" type="submit">Create project</button></form>`;}
function clientModal(c=null){return `${modalHead('Clients',c?'Edit client':'Add client')}<form id="client-form" class="stack-form" data-client-id="${c?.id||''}"><label>Name / business<input name="name" required value="${esc(c?.name||'')}"></label><div class="form-grid two"><label>Email<input type="email" name="email" value="${esc(c?.email||'')}"></label><label>Phone<input name="phone" value="${esc(c?.phone||'')}"></label></div><label>Company<input name="company" value="${esc(c?.company||'')}"></label>${isMainOwner()?`<label class="toggle-line test-toggle"><input type="checkbox" name="isTest" ${c?.isTest?'checked':''}> Test / dummy client</label>`:''}<button class="primary-button">${c?'Save client':'Add client'}</button></form>`;}
function clientDetail(c,selectedProjectId=''){
  const allProjects=state.workspace.projects.filter(p=>p.clientId===c.id),ps=allProjects.filter(p=>!p.archived),invs=state.workspace.invoices.filter(i=>i.clientId===c.id),contracts=state.workspace.contracts.filter(x=>allProjects.some(p=>p.id===x.projectId)&&!x.archived);
  const targetProject=(selectedProjectId&&ps.find(p=>p.id===selectedProjectId))||ps.find(isCompletedProject)||ps[0]||null;
  return `${modalHead('Client Vault',c.name||'Client','One client vault connects identity, projects, agreements, billing and automated Google Drive asset handovers.')}
    <div class="client-detail-summary"><div class="avatar xlarge">${esc((c.name||'C')[0])}</div><div><div class="role-badges">${c.isTest?'<span class="status-chip amber">TEST DATA</span>':''}</div><h3>${esc(c.company||c.name||'Client')}</h3><p>${esc(c.email||'No email')} · ${esc(c.phone||'No phone')}</p><small>Client ID ${esc(c.id.slice(0,10))}</small></div></div>
    <div class="button-row">${canEditClient(c)?`<button class="primary-button" data-edit-client="${c.id}">Edit client</button><button class="secondary-button" data-archive-client="${c.id}">${c.archived?'Restore':'Archive'}</button>`:''}${isMainOwner()&&!allProjects.length?`<button class="danger-button" data-delete-client="${c.id}">Delete</button>`:''}</div>
    ${targetProject?`
      <div class="vault-drive-section">
        ${ps.length>1?`<label class="vault-project-picker"><span>TARGET PROJECT FOR ASSET UPLOAD</span><select data-vault-upload-project-select="${esc(c.id)}">${ps.map(p=>`<option value="${esc(p.id)}" ${p.id===targetProject.id?'selected':''}>${esc(p.name)} (${esc((p.status||'active').replaceAll('_',' '))})</option>`).join('')}</select></label>`:''}
        ${driveAssetUploaderBlock(targetProject,{modalType:'client-vault',clientId:c.id})}
        <div class="button-row">
          <button type="button" class="secondary-button" data-generate-handover="${esc(targetProject.id)}">Manage Handover Link</button>
          <button type="button" class="secondary-button" data-preview-handover="${esc(targetProject.id)}">Open Client Portal Preview ↗</button>
        </div>
      </div>
    `:''}
    <div class="client-related-grid"><section class="panel"><span class="eyebrow">Projects</span><h3>${ps.length}</h3>${ps.length?ps.slice(0,8).map(p=>`<div class="related-row"><button class="text-button" data-open-project="${p.id}"><span>${esc(p.name)}</span></button>${isCompletedProject(p)?`<button class="primary-button compact" data-generate-handover="${p.id}">Handover Link</button>`:`<small>${esc(p.status||'active')}</small>`}</div>`).join(''):'<p class="muted-copy">No active projects.</p>'}</section><section class="panel"><span class="eyebrow">Invoices</span><h3>${invs.length}</h3>${invs.length?invs.slice(0,8).map(i=>`<div class="related-row"><span>${esc(i.invoiceNo||'Invoice')}</span><small>${fmt(i.amount,i.currency||'NGN')} · ${esc(i.status||'draft')}</small></div>`).join(''):'<p class="muted-copy">No invoices.</p>'}</section><section class="panel"><span class="eyebrow">Contracts</span><h3>${contracts.length}</h3>${contracts.length?contracts.slice(0,8).map(x=>`<div class="related-row"><span>${esc(x.title||'Agreement')}</span><small>${esc(x.status||'draft')}</small></div>`).join(''):'<p class="muted-copy">No agreements.</p>'}</section></div>`;
}

function publicRequestModal(service){return `${modalHead('Request creative work',service?.name||'Custom request','Submitting a request does not accept a job, lock a final price or create a contract.')}<form id="public-request-form" class="stack-form"><input type="hidden" name="serviceId" value="${esc(service?.id||'')}"><label>Your name<input name="name" required></label><label>Email<input type="email" name="email" required></label><label>Business / organization<input name="business"></label><label>What do you need?<textarea name="note" required>${service?`I am interested in ${service.name}.`:''}</textarea></label><label class="toggle-line"><input type="checkbox" required> I understand previews and proposals remain protected until final release.</label><button class="primary-button">Send request</button></form>`;}
function editProjectModal(p){const clients=(state.workspace.clients||[]).filter(c=>!c.archived||c.id===p.clientId),workers=activeWorkers();return `${modalHead('Project','Edit, assign & reassign','Every project control lives here — including final asset handover links.')}<form id="edit-project-form" class="stack-form" data-project-id="${p.id}"><label>Project name<input name="name" value="${esc(p.name||'')}" required></label><div class="form-grid two"><label>Client<select name="clientId"><option value="">No client</option>${clients.map(c=>`<option value="${c.id}" ${c.id===p.clientId?'selected':''}>${esc(c.name)} · ${esc(c.email||'no email')}</option>`).join('')}</select></label><label>Status<select name="status"><option value="active" ${p.status==='active'?'selected':''}>Active</option><option value="on_hold" ${p.status==='on_hold'?'selected':''}>On hold</option><option value="review" ${p.status==='review'?'selected':''}>In review</option><option value="completed" ${p.status==='completed'?'selected':''}>Completed</option><option value="closed" ${p.status==='closed'?'selected':''}>Closed</option></select></label></div><div class="form-grid two"><label>Deadline<input type="date" name="deadline" value="${esc(p.deadline||'')}"></label><label>Agreed value<input type="number" name="contractValue" min="0" value="${Number(projectValue(p))}"></label></div><label>Final assets URL (Google Drive or Firebase Storage)<input type="url" name="finalAssetsUrl" value="${esc(p.finalAssetsUrl||'')}" placeholder="https://drive.google.com/... or https://firebasestorage.googleapis.com/..."></label><label>Scope / description<textarea name="scopeLabel">${esc(p.scopeLabel||'')}</textarea></label><fieldset><legend>Assignments</legend><div class="assignment-picker"><div><span class="field-caption">Managers · add/remove/replace</span>${workers.map(u=>`<label><input type="checkbox" name="managerIds" value="${u.id}" ${p.managementUserIds?.includes(u.id)?'checked':''}> <span>${esc(u.displayName)} <small>${esc(u.email||'')}</small></span></label>`).join('')||'<small>No approved workers.</small>'}</div><div><span class="field-caption">Workers · leave all clear for Unassigned</span>${workers.map(u=>`<label><input type="checkbox" name="workerIds" value="${u.id}" ${p.workerIds?.includes(u.id)?'checked':''}> <span>${esc(u.displayName)} <small>${esc(roleLabel(primaryRole(u)))}</small></span></label>`).join('')||'<small>No approved workers.</small>'}</div></div></fieldset>${isMainOwner()?`<label class="toggle-line test-toggle"><input type="checkbox" name="isTest" ${p.isTest?'checked':''}> Test / dummy project</label>`:''}<button class="primary-button">Save project & assignments</button></form>`;}
function serviceModal(s=null){const cats=currentCategories();return `${modalHead('Service catalogue',s?'Edit service':'Create service')}<form id="service-form" class="stack-form" data-service-id="${s?.id||''}"><div class="form-grid two"><label>Name<input name="name" required value="${esc(s?.name||'')}"></label><label>Category<select name="categoryId">${cats.map(c=>`<option value="${c.id}" ${c.id===s?.categoryId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label></div><label>Description<textarea name="description">${esc(s?.description||'')}</textarea></label><div class="form-grid two"><label>Pricing mode<select name="pricingMode"><option value="custom" ${s?.pricingMode==='custom'?'selected':''}>Custom quote</option><option value="fixed" ${s?.pricingMode==='fixed'?'selected':''}>Fixed</option><option value="starting" ${s?.pricingMode==='starting'?'selected':''}>Starting from</option><option value="per_unit" ${s?.pricingMode==='per_unit'?'selected':''}>Per unit</option></select></label><label>Price<input type="number" name="price" value="${Number(s?.price||s?.startingPrice||0)}"></label></div><label>Workflow template<select name="workflowTemplateId"><option value="">Custom / none</option>${Object.values(workflowTemplates).map(w=>`<option value="${w.id}" ${w.id===s?.workflowTemplateId?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label><label class="toggle-line"><input type="checkbox" name="published" ${s?.published?'checked':''}> Publish this service on the public StudioDesk page</label><button class="primary-button">${s?'Save service':'Create service'}</button></form>`;}
function categoryModal(c=null){return `${modalHead('Catalogue',c?'Edit category':'Create category')}<form id="category-form" class="stack-form" data-category-id="${c?.id||''}"><label>Category name<input name="name" required value="${esc(c?.name||'')}" placeholder="e.g. Motion Design"></label><button class="primary-button">${c?'Save category':'Create category'}</button></form>`;}
function packageModal(p=null){const services=currentServices();return `${modalHead('Package templates',p?'Edit template':'Create template','Reusable packages are optional quoting tools, not mandatory project types.')}<form id="package-form" class="stack-form" data-package-id="${p?.id||''}"><label>Template name<input name="name" required value="${esc(p?.name||'')}"></label><label>Description<textarea name="description">${esc(p?.description||'')}</textarea></label><fieldset><legend>Included services</legend><div class="checkbox-list">${services.map(s=>`<label><input type="checkbox" name="serviceIds" value="${s.id}" ${p?.serviceIds?.includes(s.id)?'checked':''}><span>${esc(s.name)} <small>${priceLabel(s)}</small></span></label>`).join('')}</div></fieldset><div class="form-grid two"><label>Pricing<select name="pricingMode"><option value="calculated" ${p?.pricingMode!=='custom'?'selected':''}>Calculate from services</option><option value="custom" ${p?.pricingMode==='custom'?'selected':''}>Custom package price</option></select></label><label>Custom price<input type="number" name="customPrice" value="${Number(p?.customPrice||0)}"></label></div><label class="toggle-line"><input type="checkbox" name="published" ${p?.published?'checked':''}> Publish package</label><button class="primary-button">Save template</button></form>`;}
function workflowModal(w=null){const steps=(w?.steps||[]).map((x,i)=>Array.isArray(x)?`${x[1]} | ${x[2]||1}`:`${x.label||'Step'} | ${x.weight||1}`).join('\n');return `${modalHead('Workflow standard',w?'Edit workflow':'Create workflow','One line per step: Step label | weight. Services can point to these standards, and project task lists can be generated from them.')}<form id="workflow-form" class="stack-form" data-workflow-id="${w?.id||''}"><label>Name<input name="name" required value="${esc(w?.name||'')}"></label><label>Steps<textarea name="stepsText" rows="10" placeholder="Confirm brief | 1\nResearch | 2\nDesign | 4\nInternal review | 1\nClient review | 1\nFinal QA | 1">${esc(steps)}</textarea></label><button class="primary-button">Save workflow</button></form>`;}
function taskModal(projectId='',t=null){const workers=activeWorkers(),fixedProjectId=projectId||t?.projectId||'',p=fixedProjectId?projectById(fixedProjectId):null,manager=t?canManageProject(p):true,operational=t&&t.assigneeIds?.includes(state.authUser?.uid)&&!manager,manageable=projects().filter(canManageProject);const projectField=fixedProjectId?`<input type="hidden" name="projectId" value="${esc(fixedProjectId)}"><div class="locked-context"><span>Project</span><strong>${esc(p?.name||'Project')}</strong></div>`:`<label>Project<select name="projectId" required><option value="">Select project</option>${manageable.map(x=>`<option value="${x.id}">${esc(x.name)} · ${esc(x.clientName||'')}</option>`).join('')}</select></label>`;return `${modalHead('Production',t?'Edit task':'Create task',operational?'You can update operational status on your assigned task.':'Assignments can contain multiple workers and can be changed later.') }<form id="task-form" class="stack-form" data-task-id="${t?.id||''}">${projectField}<label>Task title<input name="title" required value="${esc(t?.title||'')}" ${operational?'disabled':''}></label><label>Details / expected output<textarea name="details" ${operational?'disabled':''}>${esc(t?.details||'')}</textarea></label><div class="form-grid two"><label>Deadline<input type="date" name="deadline" value="${esc(t?.deadline||'')}" ${operational?'disabled':''}></label><label>Priority<select name="priority" ${operational?'disabled':''}><option value="normal" ${t?.priority==='normal'||!t?'selected':''}>Normal</option><option value="high" ${t?.priority==='high'?'selected':''}>High</option><option value="urgent" ${t?.priority==='urgent'?'selected':''}>Urgent</option></select></label></div><div class="form-grid two"><label>Status<select name="status"><option value="not-started" ${t?.status==='not-started'||!t?'selected':''}>Not started</option><option value="in-progress" ${t?.status==='in-progress'?'selected':''}>In progress</option><option value="blocked" ${t?.status==='blocked'?'selected':''}>Blocked</option><option value="done" ${['done','approved'].includes(t?.status)?'selected':''}>Complete</option></select></label><label>Estimated hours<input type="number" step="0.5" min="0" name="estimatedHours" value="${Number(t?.estimatedHours||1)}" ${operational?'disabled':''}></label></div><label>Blocked reason<textarea name="blockedReason" placeholder="Required when blocked">${esc(t?.blockedReason||'')}</textarea></label>${!operational?`<fieldset><legend>Assigned workers</legend><div class="worker-checkbox-grid">${workers.map(u=>`<label><input type="checkbox" name="assigneeIds" value="${u.id}" ${t?.assigneeIds?.includes(u.id)?'checked':''}><span>${esc(u.displayName)}<small>${esc(u.email||'')}</small></span></label>`).join('')||'<small>No approved workers. Leave task unassigned.</small>'}</div></fieldset>`:''}<button class="primary-button">${t?'Save task':'Create task'}</button></form>`;}
function moodboardModal(projectId,m=null){return `${modalHead('Creative workspace',m?'Edit moodboard':'Create moodboard')}<form id="moodboard-form" class="stack-form" data-moodboard-id="${m?.id||''}"><input type="hidden" name="projectId" value="${projectId||m?.projectId||''}"><label>Board title<input name="title" required value="${esc(m?.title||'')}" placeholder="Visual direction 01"></label><label>Description<textarea name="description">${esc(m?.description||'')}</textarea></label><button class="primary-button">${m?'Save moodboard':'Create moodboard'}</button></form>`;}
function moodItemModal(moodboardId,item=null){return `${modalHead('Moodboard',item?'Edit reference':'Add reference')}<form id="mood-item-form" class="stack-form" data-item-id="${item?.id||''}"><input type="hidden" name="moodboardId" value="${moodboardId||item?.moodboardId||''}"><label>Image URL / Drive image URL<input name="imageUrl" value="${esc(item?.imageUrl||'')}" placeholder="https://..."></label><label>Source URL<input name="sourceUrl" value="${esc(item?.sourceUrl||'')}" placeholder="https://..."></label><label>Caption<input name="caption" required value="${esc(item?.caption||'')}"></label><label>Design note<textarea name="note" placeholder="Why this reference matters">${esc(item?.note||'')}</textarea></label><button class="primary-button">${item?'Save reference':'Add reference'}</button></form>`;}
function standardContractTerms(p){
  const client=p?.clientName||'the Client';
  const project=p?.name||'the Project';

  return `GENERAL CREATIVE SERVICES AGREEMENT

1. PROJECT & SCOPE
Wiscode Studio will provide the creative services and deliverables agreed for "${project}" for ${client}. The project record, approved proposal, service list, quotation or written brief forms part of the agreed scope.

2. CLIENT RESPONSIBILITIES
The Client will provide accurate information, required brand materials, content, references, approvals and feedback reasonably needed to complete the work. The Client confirms that materials supplied to Wiscode Studio may legally be used for the project.

3. FEES & PAYMENT
The agreed project value and any payment milestones are stated in this agreement and related invoices. Work, delivery or release of final files may be paused where an agreed payment is overdue. Additional work outside the agreed scope may require a revised quote or separate invoice.

4. REVISIONS & CHANGE REQUESTS
Revisions are limited to the scope and revision allowance agreed for the project. New directions, additional deliverables or substantial changes after approval may be treated as additional work and quoted separately.

5. TIMELINE & DELAYS
Timelines depend on timely feedback, approvals, content and payments from the Client. Delays caused by missing information, changed scope or delayed approvals may move the delivery date.

6. APPROVAL & FINAL DELIVERY
Client approval confirms acceptance of the relevant creative direction or deliverable. Final production files are released only after applicable quality checks and required payments have been verified.

7. INTELLECTUAL PROPERTY
Upon full payment, rights in the approved final deliverables are transferred or licensed to the Client as agreed for the project. Wiscode Studio retains ownership of unused concepts, working files, internal methods, templates, pre-existing materials and production systems unless expressly agreed otherwise. Third-party assets remain subject to their respective licences.

8. PORTFOLIO & PUBLICITY
Unless the project is confidential or the Client requests otherwise in writing, Wiscode Studio may display approved completed work for portfolio, case-study and promotional purposes.

9. CONFIDENTIALITY
Both parties will take reasonable care with confidential business information received through the project and will not intentionally disclose confidential material except where necessary to perform the work or where disclosure is legally required.

10. CANCELLATION
If a project is cancelled after work has begun, the Client remains responsible for completed work, approved milestones and reasonable non-recoverable costs already incurred. Any refund or remaining amount will be determined from the work completed and payments already received.

11. ACCEPTANCE
Approval, signature or other recorded acceptance of this agreement confirms that both parties intend to proceed according to the agreed scope, commercial terms and project records.

This contract text is an editable StudioDesk starting template and may be customized for the specific project.`;
}

function contractModal(projectId,c=null){
  const p=projectById(projectId);

  const existingTerms=String(c?.terms||'').trim();
  const terms=existingTerms||standardContractTerms(p);

  const milestones=(c?.milestones||[])
    .map(m=>`${m.label} | ${m.amount}`)
    .join('\n');

  return `${modalHead(
    'Commercial agreement',
    c?'Edit contract':'Create contract',
    'Start from the Wiscode standard agreement, then customise the clauses, milestones and commercial terms for this project.'
  )}

  <form id="contract-form"
        class="stack-form"
        data-contract-id="${c?.id||''}">

    <input type="hidden"
           name="projectId"
           value="${projectId}">

    <div class="info-box">
      <strong>Standard editable agreement</strong><br>
      StudioDesk has pre-filled Wiscode Studio's general creative-services copy.
      Edit anything required for this client before issuing it.
      The template should be professionally reviewed before being adopted as Wiscode's definitive legal wording.
    </div>

    <label>
      Agreement title
      <input
        name="title"
        value="${esc(c?.title||`${p?.name||'Project'} Agreement`)}">
    </label>

    <div class="form-grid two">

      <label>
        Contract value
        <input
          type="number"
          name="value"
          value="${Number(c?.value||p?.contractValue||p?.totalValue||0)}">
      </label>

      <label>
        Currency
        <select name="currency">
          <option value="NGN" ${(c?.currency||p?.currency||'NGN')==='NGN'?'selected':''}>NGN</option>
          <option value="USD" ${(c?.currency||p?.currency)==='USD'?'selected':''}>USD</option>
          <option value="GBP" ${(c?.currency||p?.currency)==='GBP'?'selected':''}>GBP</option>
        </select>
      </label>

    </div>

    <label>
      Contract terms
      <textarea
        name="terms"
        rows="24">${esc(terms)}</textarea>
      <small>
        This is working contract copy—not a locked template.
        Modify clauses to match the actual agreement before sending.
      </small>
    </label>

    <label>
      Existing signed contract / Drive URL
      <input
        name="documentUrl"
        value="${esc(c?.documentUrl||'')}"
        placeholder="Optional link to an externally signed agreement">
    </label>

    <label>
      Payment milestones
      <textarea
        name="milestonesText"
        rows="5"
        placeholder="Initial payment | 50000
Final balance | 50000">${esc(milestones)}</textarea>
      <small>One milestone per line: Description | Amount</small>
    </label>

    <label>
      Agreement status
      <select name="status">

        <option value="draft"
          ${!c||c?.status==='draft'?'selected':''}>
          Draft
        </option>

        ${canFinalizeCommercial()?`
          <option value="sent"
            ${c?.status==='sent'?'selected':''}>
            Sent
          </option>

          <option value="accepted"
            ${c?.status==='accepted'?'selected':''}>
            Accepted
          </option>

          <option value="signed"
            ${c?.status==='signed'?'selected':''}>
            Signed
          </option>
        `:''}

      </select>

      <small>
        ${canFinalizeCommercial()
          ?'You can finalize agreement status.'
          :'Workers prepare drafts; Finance/Admin finalizes sending and signing states.'}
      </small>
    </label>

    <button class="primary-button">
      Save agreement
    </button>

  </form>`;
}


function serviceListModal(){const rows=currentServices().filter(x=>x.active!==false);return `${modalHead('Client document','Create service list / order form','Select services, adjust quantities and share a branded client-facing list.')}<form id="service-list-form" class="stack-form"><label>Client / recipient<input name="clientName" placeholder="Client or company"></label><div class="service-order-picker">${rows.map(x=>`<label class="service-order-row"><input type="checkbox" name="serviceIds" value="${x.id}"><span><strong>${esc(x.name)}</strong><small>${esc(x.description||'')}</small></span><b>${fmt(x.price||0,x.currency||'NGN')}</b></label>`).join('')}</div><label>Notes<textarea name="notes" placeholder="Validity, scope notes or next steps"></textarea></label><button class="primary-button">Preview / Share service list</button></form>`;}
function lineItemRowHtml(item={description:'',qty:1,unitPrice:0},currency='NGN'){
  const qty=Math.max(1,Number(item.qty||1)),price=Math.max(0,Number(item.unitPrice||0));
  return `<div class="line-item-row">
    <input type="text" name="itemDesc" placeholder="Ordered item / deliverable" value="${esc(item.description||'')}" />
    <input type="number" name="itemQty" min="1" step="1" value="${qty}" aria-label="Quantity" />
    <input type="number" name="itemPrice" min="0" step="0.01" value="${price}" aria-label="Unit price" />
    <span class="line-item-total">${fmt(qty*price,currency)}</span>
    <button type="button" class="line-item-remove" data-remove-line-item aria-label="Remove item">×</button>
  </div>`;
}
function invoiceModal(projectId='',invoice=null){
  const ps=projects().filter(canDraftProjectCommercial),editing=Boolean(invoice),account=invoicePaymentDetails(invoice?.paymentDetails);
  const currency=invoice?.currency||'NGN';
  const catalogServices=(state.workspace.services?.length?state.workspace.services:(typeof starterServices!=='undefined'?starterServices:[])).filter(s=>s.active!==false);
  const existingItems=normalizeLineItems(invoice?.lineItems);
  const initialRows=existingItems.length?existingItems:[{description:invoice?.milestoneLabel||'',qty:1,unitPrice:Number(invoice?.amount||0)}];
  const bd=invoice?invoiceBreakdown(invoice):{subtotal:0,discount:0,taxRate:0,taxAmount:0,total:0};
  return `${modalHead('Finance',editing?'Edit draft invoice':'Create draft invoice',editing?'Drafts remain editable and private until sent.':'Add every item the client ordered for an itemized invoice and receipt breakdown.')}<form id="invoice-form" class="stack-form" data-invoice-id="${invoice?.id||''}">
    <div class="form-grid two">
      <label>Project<select name="projectId" required ${editing?'disabled':''}><option value="">Select project</option>${ps.map(p=>`<option value="${p.id}" ${(p.id===(invoice?.projectId||projectId))?'selected':''}>${esc(p.name)} · ${esc(p.clientName||'')}</option>`).join('')}</select>${editing?`<input type="hidden" name="projectId" value="${invoice.projectId}">`:''}</label>
      <label>Currency<select name="currency" id="invoice-currency-select"><option ${currency==='NGN'?'selected':''}>NGN</option><option ${currency==='USD'?'selected':''}>USD</option><option ${currency==='GBP'?'selected':''}>GBP</option></select></label>
    </div>
    <fieldset class="line-items-fieldset">
      <legend>Ordered Items Breakdown</legend>
      <div class="line-items-toolbar">
        ${catalogServices.length?`<select id="invoice-quick-service" aria-label="Add from service catalogue"><option value="">+ Quick-add from services…</option>${catalogServices.map(s=>`<option value="${esc(s.id)}" data-name="${esc(s.name)}" data-price="${Number(s.price||s.startingPrice||0)}">${esc(s.name)} (${fmt(s.price||s.startingPrice||0,currency)})</option>`).join('')}</select>`:'<span></span>'}
        <button type="button" class="secondary-button compact" id="add-invoice-line-item">+ Add Item</button>
      </div>
      <div class="line-items-head"><span>Item / Deliverable</span><span>Qty</span><span>Unit Price</span><span>Total</span><span></span></div>
      <div id="invoice-line-items" class="line-items-list">${initialRows.map(r=>lineItemRowHtml(r,currency)).join('')}</div>
      <div class="form-grid two line-items-adjustments">
        <label>Discount (${currency})<input type="number" name="discount" min="0" step="0.01" value="${Number(invoice?.discount||0)}"></label>
        <label>Tax / VAT (%)<input type="number" name="taxRate" min="0" max="100" step="0.1" value="${Number(invoice?.taxRate||0)}"></label>
      </div>
      <div class="line-items-summary">
        <div><span>Subtotal</span><strong id="invoice-calc-subtotal">${fmt(bd.subtotal,currency)}</strong></div>
        <div><span>Discount</span><strong id="invoice-calc-discount">-${fmt(bd.discount,currency)}</strong></div>
        <div><span>Tax</span><strong id="invoice-calc-tax">${fmt(bd.taxAmount,currency)}</strong></div>
        <div class="grand-total"><span>Invoice Total</span><strong id="invoice-calc-total">${fmt(bd.total||Number(invoice?.amount||0),currency)}</strong></div>
      </div>
    </fieldset>
    <div class="form-grid two">
      <label>Total Amount (auto-calculated from items)<input type="number" name="amount" id="invoice-amount-input" required min="0" step="0.01" value="${Number(invoice?.amount||0)}"></label>
      <label>Due date<input type="date" name="dueDate" value="${esc(invoice?.dueDate||'')}"></label>
    </div>
    <label>Purpose / milestone<input name="milestoneLabel" value="${esc(invoice?.milestoneLabel||'')}" placeholder="50% deposit, final balance, etc."></label>
    <fieldset><legend>Payment account</legend><label>Account name<input name="accountName" required value="${esc(account.accountName)}"></label><label>Bank<input name="bank" required value="${esc(account.bank)}"></label><label>Account number<input name="accountNumber" required inputmode="numeric" pattern="[0-9]{10}" minlength="10" maxlength="10" value="${esc(account.accountNumber)}"></label><label>Phone number<input name="paymentPhone" type="tel" value="${esc(account.phone)}"></label></fieldset>
    <label>Notes<textarea name="notes">${esc(invoice?.notes||'')}</textarea></label>
    <button class="primary-button">${editing?'Save draft changes':'Save draft invoice'}</button>
  </form>`;
}
function paymentModal(invoice){return `${modalHead('Payment','Record payment for verification')}<form id="payment-form" class="stack-form" data-invoice-id="${invoice.id}"><div class="info-box">${esc(invoice.invoiceNo)} · Balance ${fmt(invoice.balance,invoice.currency||'NGN')}</div><label>Amount received / claimed<input type="number" name="amount" required value="${Number(invoice.balance||0)}"></label><label>Method<select name="method"><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="card_manual">Card / POS</option><option value="other">Other</option></select></label><label>Reference / narration<input name="reference"></label><label>Evidence / receipt URL<input name="evidenceUrl" placeholder="Drive link or image URL"></label><label>Notes<textarea name="notes"></textarea></label><button class="primary-button">Submit for verification</button></form>`;}
function expenseModal(x=null){
  const ps=(state.workspace.projects||[]).filter(p=>!p.archived);
  return `${modalHead('Finance',x?'Edit draft expense':'Record expense','Draft first, then record it into financial history.')}<form id="expense-form" class="stack-form" data-expense-id="${x?.id||''}"><label>Item / purpose<input name="item" required value="${esc(x?.item||'')}" placeholder="Printing, transport, stock image, subscription…"></label><div class="form-grid two"><label>Amount<input type="number" name="amount" min="0.01" step="0.01" required value="${Number(x?.amount||0)}"></label><label>Currency<select name="currency"><option ${x?.currency==='NGN'?'selected':''}>NGN</option><option ${x?.currency==='USD'?'selected':''}>USD</option><option ${x?.currency==='GBP'?'selected':''}>GBP</option></select></label></div><div class="form-grid two"><label>Date<input type="date" name="date" value="${esc(x?.date||new Date().toISOString().slice(0,10))}"></label><label>Project (optional)<select name="projectId"><option value="">Studio / general</option>${ps.map(p=>`<option value="${p.id}" ${p.id===x?.projectId?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div><div class="form-grid two"><label>Vendor / paid to<input name="vendor" value="${esc(x?.vendor||'')}"></label><label>Method<select name="method"><option value="bank_transfer" ${x?.method==='bank_transfer'?'selected':''}>Bank transfer</option><option value="cash" ${x?.method==='cash'?'selected':''}>Cash</option><option value="card" ${x?.method==='card'?'selected':''}>Card / POS</option><option value="other" ${x?.method==='other'?'selected':''}>Other</option></select></label></div><label>Reference / receipt<input name="reference" value="${esc(x?.reference||'')}"></label><label>Notes<textarea name="notes">${esc(x?.notes||'')}</textarea></label><button class="primary-button">${x?'Save draft expense':'Create draft expense'}</button></form>`;
}

function inviteModal(){return `${modalHead('Team','Invite worker')}<form id="invite-form" class="stack-form"><label>Email<input type="email" name="email" required></label><label>Intended role<select name="requestedRole"><option value="designer">Designer</option><option value="worker">Worker</option><option value="project_manager">Project Manager</option><option value="finance">Finance</option></select></label><button class="primary-button">Create invite record</button><p class="small-copy">This creates a controlled invite record. Until automatic email is connected, share the StudioDesk portal link with the worker; they create an account with this email and remain pending until approval.</p></form>`;}
function accountAccessModal(u){const rs=rolesOf(u);return `${modalHead('Account access','Manage '+(u.displayName||u.email||'account'),'Roles remain editable after approval. One identity can hold multiple roles and switch workspaces.')}<form id="account-access-form" class="stack-form" data-user-id="${u.id}"><div class="identity-summary"><div class="avatar large">${u.profilePhotoUrl?`<img src="${esc(u.profilePhotoUrl)}" alt="">`:esc((u.displayName||'U')[0])}</div><div><strong>${esc(u.displayName||'')}</strong><small>${esc(u.email||'')} · UID ${esc(u.id.slice(0,10))}</small></div></div><fieldset><legend>Roles & access</legend>${roleCheckboxes(u,'roles')}</fieldset><div class="form-grid two"><label>Default workspace<select name="defaultWorkspace">${rs.includes('owner')?`<option value="owner" ${u.defaultWorkspace==='owner'?'selected':''}>Owner</option>`:''}${ROLE_OPTIONS.map(([r,l])=>`<option value="${r}" ${u.defaultWorkspace===r?'selected':''}>${l}</option>`).join('')}</select></label><label>Account status<select name="status"><option value="active" ${u.status==='active'?'selected':''}>Active</option><option value="suspended" ${u.status==='suspended'?'selected':''}>Suspended</option></select></label></div><label>Job title<input name="title" value="${esc(u.title||'')}"></label><label>Client record link<select name="clientId"><option value="">No client role/link</option>${state.workspace.clients.map(c=>`<option value="${c.id}" ${u.clientId===c.id?'selected':''}>${esc(c.name)} · ${esc(c.email||'no email')}</option>`).join('')}</select><small>Only applies when the Client role is granted. If left blank with Client selected, StudioDesk will match/create by email.</small></label><button class="primary-button">Save roles & access</button></form>`;}
function workerCardModal(u){return `${modalHead('Worker profile','StudioDesk worker card')}<div class="id-card"><div class="id-card-brand">${logo()}<span>WISCODE STUDIO</span></div><div class="id-card-body"><div class="id-photo">${u.profilePhotoUrl?`<img src="${esc(u.profilePhotoUrl)}" alt="">`:`<span>${esc((u.displayName||'W')[0])}</span>`}</div><div><span class="eyebrow">TEAM MEMBER</span><h2>${esc(u.displayName||'Worker')}</h2><p>${esc(u.title||u.role||'')}</p><small>${esc(u.email||'')}</small></div></div><div class="id-card-foot"><span>StudioDesk ID</span><code>${esc(u.id.slice(0,10).toUpperCase())}</code></div></div><button class="primary-button full" data-action="print-card">Print / Save PDF</button>`;}
function previewModal(projectId,v=null){return `${modalHead('Client review',v?'Revise preview':'Create protected preview')}<form id="preview-form" class="stack-form" data-preview-id="${v?.id||''}"><input type="hidden" name="projectId" value="${projectId||v?.projectId||''}"><label>Preview title<input name="title" required value="${esc(v?.title||'')}"></label><label>Image / Drive preview URL<input name="imageUrl" value="${esc(v?.imageUrl||'')}" placeholder="https://..."></label><label>Review note<textarea name="note">${esc(v?.note||'')}</textarea></label><label class="toggle-line"><input type="checkbox" name="clientVisible" ${v?.clientVisible!==false?'checked':''}> Client visible</label><button class="primary-button">${v?'Save revised preview':'Publish preview record'}</button></form>`;}
function commercialLabel(id){return COMMERCIAL_ROUTES.find(x=>x.id===id)?.label||'Custom';}function projectTypeLabel(id){return PROJECT_TYPES.find(x=>x.id===id)?.label||id?.replaceAll('_',' ')||'Design project';}

function bindShared(root=document){
  const notesForm=root.querySelector('#project-notes-form');if(notesForm)notesForm.querySelector('textarea').oninput=e=>{state.noteDrafts[notesForm.dataset.projectId]=e.target.value;};
  root.querySelector('#project-notes-form')?.addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget,p=projectById(form.dataset.projectId);runAction(async()=>{if(!canManageProject(p))throw new Error('You cannot edit this project.');await updateProject(p.id,{internalNotes:new FormData(form).get('internalNotes')});delete state.noteDrafts[p.id];toast('Notes saved.');},form.querySelector('button'));});
  const qa=sel=>$$(`${sel}`,root);
  const q=sel=>$(sel,root);
  qa('.modal-close').forEach(b=>b.onclick=closeModal);
  qa('[data-action="close-project-detail"]').forEach(b=>b.onclick=()=>{state.activeProjectId=null;state.modal='';render();});
  qa('[data-open-project]').forEach(b=>b.onclick=()=>{state.modal='';state.activeProjectId=b.dataset.openProject;state.activeProjectTab='overview';render();});
  qa('[data-open-client]').forEach(b=>b.onclick=()=>{const c=clientById(b.dataset.openClient);if(c)openModal(clientDetail(c));});

  qa('[data-action="edit-project"]').forEach(b=>b.onclick=()=>{const p=projectById(state.activeProjectId);if(p)openModal(editProjectModal(p));});
  qa('[data-action="archive-project"]').forEach(b=>b.onclick=()=>runAction(async()=>{const p=projectById(state.activeProjectId);if(!p)return;if(!confirm(`${p.archived?'Restore':'Archive'} ${p.name}?`))return;await archiveProject(p.id,!p.archived);await recordProjectActivity(p.id,p.archived?'project_restored':'project_archived',p.archived?'Project restored.':'Project archived.').catch(()=>{});toast(p.archived?'Project restored.':'Project archived.');render();},b));
  qa('[data-action="delete-project"]').forEach(b=>b.onclick=()=>runAction(async()=>{const p=projectById(state.activeProjectId);if(!p||!isMainOwner())return;if(!disposableProject(p))return toast('This project has issued/verified financial history. Archive it instead.','error');const phrase=prompt(`Permanent deletion removes the project and its linked disposable records. Type DELETE ${p.name} to continue.`);if(phrase!==`DELETE ${p.name}`)return;await deleteProject(p.id);state.activeProjectId=null;state.modal='';toast('Project and linked disposable records deleted.');render();},b));

  qa('[data-task-toggle]').forEach(b=>b.onclick=()=>runAction(async()=>{const t=state.workspace.tasks.find(x=>x.id===b.dataset.taskToggle);if(!t||!canOperateTask(t))return;await updateTask(t.id,{status:['done','approved'].includes(t.status)?'not-started':'done',blockedReason:''});toast(['done','approved'].includes(t.status)?'Task reopened.':'Task completed.');},b));
  qa('[data-edit-task]').forEach(b=>b.onclick=()=>{const t=state.workspace.tasks.find(x=>x.id===b.dataset.editTask);if(t)openModal(taskModal(t.projectId,t));});  qa('[data-archive-task]').forEach(b=>b.onclick=()=>runAction(async()=>{const t=state.workspace.tasks.find(x=>x.id===b.dataset.archiveTask);if(!t||!canManageProject(projectById(t.projectId)))return;const next=!t.archived;if(confirm(`${next?'Archive':'Restore'} task “${t.title}”?`)){await updateTask(t.id,{archived:next});toast(next?'Task archived.':'Task restored.');}},b));
  qa('[data-delete-task]').forEach(b=>b.onclick=()=>runAction(async()=>{const t=state.workspace.tasks.find(x=>x.id===b.dataset.deleteTask);if(!t||!canManageProject(projectById(t.projectId)))return;if(confirm(`Delete task “${t.title}”? This is intended for mistakes/test tasks.`)){await deleteTask(t.id);toast('Task deleted.');}},b));
  qa('[data-action="add-task"]').forEach(b=>b.onclick=()=>openModal(taskModal(state.activeProjectId)));
  qa('[data-action="global-add-task"]').forEach(b=>b.onclick=()=>openModal(taskModal()));

  qa('[data-edit-client]').forEach(b=>b.onclick=()=>{const c=clientById(b.dataset.editClient);if(c)openModal(clientModal(c));});  qa('[data-archive-client]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=clientById(b.dataset.archiveClient);if(!c)return;const next=!c.archived;if(confirm(`${next?'Archive':'Restore'} ${c.name}? ${next?'Existing project links are preserved.':''}`)){await archiveClient(c.id,next);state.modal='';toast(next?'Client archived.':'Client restored.');render();}},b));
  qa('[data-delete-client]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=clientById(b.dataset.deleteClient);if(!c||!isMainOwner())return;const linked=state.workspace.projects.some(p=>p.clientId===c.id);if(linked)return toast('Reassign or delete the client’s projects before deleting this client.','error');if(confirm(`Permanently delete ${c.name}?`)){await deleteClient(c.id);state.modal='';toast('Client deleted.');render();}},b));

  qa('[data-edit-service]').forEach(b=>b.onclick=()=>openModal(serviceModal(currentServices().find(x=>x.id===b.dataset.editService))));
  qa('[data-duplicate-service]').forEach(b=>b.onclick=()=>runAction(async()=>{const src=currentServices().find(x=>x.id===b.dataset.duplicateService);if(!src)return;const {id,...copy}=src;await saveService(null,{...copy,name:`${src.name} Copy`,published:false,active:true});toast('Service duplicated as a private copy.');},b));
  qa('[data-archive-service]').forEach(b=>b.onclick=()=>runAction(async()=>{const src=currentServices().find(x=>x.id===b.dataset.archiveService);if(!src)return;const restoring=src.active===false;await saveService(src.id,{active:restoring,published:restoring?Boolean(src.published):false});toast(restoring?'Service restored.':'Service archived.');},b));
  qa('[data-delete-service]').forEach(b=>b.onclick=()=>runAction(async()=>{const src=currentServices().find(x=>x.id===b.dataset.deleteService);if(src&&confirm(`Delete service “${src.name}”? Existing project snapshots are not changed.`)){await deleteService(src.id);toast('Service deleted.');}},b));
  qa('[data-edit-category]').forEach(b=>b.onclick=()=>{const c=currentCategories().find(x=>x.id===b.dataset.editCategory);if(c)openModal(categoryModal(c));});
  qa('[data-delete-category]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=currentCategories().find(x=>x.id===b.dataset.deleteCategory);if(!c)return;if(currentServices().some(x=>x.categoryId===c.id))return toast('Move or delete the services in this category first.','error');if(confirm(`Delete category “${c.name}”?`)){await deleteServiceCategory(c.id);if(state.serviceFilter===c.id)state.serviceFilter='all';toast('Category deleted.');}},b));

  qa('[data-edit-workflow]').forEach(b=>{const rows=state.workspace.standards?.length?state.workspace.standards:Object.values(workflowTemplates);b.onclick=()=>openModal(workflowModal(rows.find(w=>w.id===b.dataset.editWorkflow)));});
  qa('[data-archive-workflow]').forEach(b=>b.onclick=()=>runAction(async()=>{const w=(state.workspace.standards||[]).find(x=>x.id===b.dataset.archiveWorkflow);if(!w)return;await archiveWorkflowTemplate(w.id,w.active===false);toast(w.active===false?'Workflow restored.':'Workflow archived.');},b));
  qa('[data-delete-workflow]').forEach(b=>b.onclick=()=>runAction(async()=>{const w=(state.workspace.standards||[]).find(x=>x.id===b.dataset.deleteWorkflow);if(w&&confirm(`Delete workflow “${w.name}”?`)){await deleteWorkflowTemplate(w.id);toast('Workflow deleted.');}},b));

  qa('[data-edit-package]').forEach(b=>b.onclick=()=>openModal(packageModal((state.workspace.packages.length?state.workspace.packages:starterPackages).find(p=>p.id===b.dataset.editPackage))));
  qa('[data-archive-package]').forEach(b=>b.onclick=()=>runAction(async()=>{const p=state.workspace.packages.find(x=>x.id===b.dataset.archivePackage);if(!p)return;const next=!p.archived;if(confirm(`${next?'Archive':'Restore'} ${p.name}?`)){await archivePackageTemplate(p.id,next);toast(next?'Template archived.':'Template restored.');}},b));
  qa('[data-duplicate-package]').forEach(b=>b.onclick=()=>runAction(async()=>{await duplicatePackageTemplate(b.dataset.duplicatePackage);toast('Package duplicated as a private copy.');},b));
  qa('[data-delete-package]').forEach(b=>b.onclick=()=>runAction(async()=>{const p=state.workspace.packages.find(x=>x.id===b.dataset.deletePackage);if(p&&confirm(`Delete template “${p.name}”?`)){await deletePackageTemplate(p.id);toast('Template deleted.');}},b));

  qa('[data-edit-invoice]').forEach(b=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.editInvoice);b.onclick=()=>inv&&openModal(invoiceModal(inv.projectId,inv));});
  qa('[data-issue-invoice]').forEach(b=>b.onclick=()=>runAction(async()=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.issueInvoice);if(inv&&confirm(`Issue ${inv.invoiceNo} to the linked client portal? After issue, revise/void rather than silently editing it.`)){if(BYPASS_AUTH_FOR_UI_PREVIEW){state.workspace.invoices=state.workspace.invoices.map(x=>x.id===inv.id?{...x,status:'sent',clientVisible:true,issuedAt:new Date().toISOString().slice(0,10)}:x);render();}else{await issueInvoice(inv.id);}toast('Invoice issued and client-visible.');}},b));
  qa('[data-delete-draft-invoice]').forEach(b=>b.onclick=()=>runAction(async()=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.deleteDraftInvoice);if(inv&&confirm(`Delete unsent draft ${inv.invoiceNo}?`)){if(BYPASS_AUTH_FOR_UI_PREVIEW){state.workspace.invoices=state.workspace.invoices.filter(x=>x.id!==inv.id);render();}else{await deleteDraftInvoice(inv.id);}toast('Draft invoice deleted.');}},b));
  qa('[data-void-invoice]').forEach(b=>b.onclick=()=>runAction(async()=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.voidInvoice);if(!inv)return;const reason=prompt(`Reason for voiding ${inv.invoiceNo}? This remains in history.`);if(!reason?.trim())return;await voidInvoice(inv.id,reason.trim());toast('Invoice voided and preserved in history.');},b));
  qa('[data-revise-invoice]').forEach(b=>b.onclick=()=>runAction(async()=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.reviseInvoice);if(inv&&confirm(`Create a revision draft for ${inv.invoiceNo}? The current invoice stays active until the revision is actually issued.`)){const r=await createInvoiceRevision(inv);toast(`Revision ${r.invoiceNo} created privately. Original invoice is still active.`);}},b));
  qa('[data-submit-payment]').forEach(b=>{const inv=state.workspace.invoices.find(i=>i.id===b.dataset.submitPayment);b.onclick=()=>inv&&openModal(paymentModal(inv));});
  qa('[data-verify-payment]').forEach(b=>b.onclick=()=>runAction(async()=>{const pay=state.workspace.payments.find(x=>x.id===b.dataset.verifyPayment),inv=state.workspace.invoices.find(i=>i.id===pay?.invoiceId);if(pay&&confirm(`Verify ${fmt(pay.amount,pay.currency||'NGN')} as received?`)){if(BYPASS_AUTH_FOR_UI_PREVIEW){const amt=Number(pay.amount||0);state.workspace.payments=state.workspace.payments.map(x=>x.id===pay.id?{...x,status:'verified',verifiedAt:new Date().toISOString().slice(0,10)}:x);if(inv){const nextPaid=Number(inv.paidAmount||0)+amt,nextBal=Math.max(0,Number(inv.amount||0)-nextPaid);state.workspace.invoices=state.workspace.invoices.map(x=>x.id===inv.id?{...x,paidAmount:nextPaid,balance:nextBal,status:nextBal<=0?'paid':'partially_paid'}:x);}render();}else{await verifyPayment(pay,inv);}toast('Payment verified. Receipt is now ready to share.');}},b));
  qa('[data-print-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.printInvoice);if(i)openPrintDocument(i.invoiceNo||'Invoice',invoiceDoc(i));});
  qa('[data-share-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.shareInvoice);if(i)openModal(receiptShareModal(i,latestVerifiedPaymentFor(i)||null));});
  qa('[data-receipt-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.receiptInvoice),pay=latestVerifiedPaymentFor(i);if(i&&pay)openModal(receiptShareModal(i,pay));else toast('No verified payment found for this invoice.','error');});

  qa('[data-edit-expense]').forEach(b=>{const x=state.workspace.expenses.find(v=>v.id===b.dataset.editExpense);b.onclick=()=>x&&openModal(expenseModal(x));});
  qa('[data-record-expense]').forEach(b=>b.onclick=()=>runAction(async()=>{const x=state.workspace.expenses.find(v=>v.id===b.dataset.recordExpense);if(x&&confirm(`Record ${fmt(x.amount,x.currency||'NGN')} for “${x.item||'expense'}”? After recording, use Void for corrections.`)){await recordExpense(x.id);toast('Expense recorded in financial history.');}},b));
  qa('[data-delete-expense]').forEach(b=>b.onclick=()=>runAction(async()=>{const x=state.workspace.expenses.find(v=>v.id===b.dataset.deleteExpense);if(x&&confirm(`Delete draft expense “${x.item||'expense'}”?`)){await deleteDraftExpense(x.id);toast('Draft expense deleted.');}},b));
  qa('[data-void-expense]').forEach(b=>b.onclick=()=>runAction(async()=>{const x=state.workspace.expenses.find(v=>v.id===b.dataset.voidExpense);if(!x)return;const reason=prompt(`Reason for voiding “${x.item||'expense'}”?`);if(!reason?.trim())return;await voidExpense(x.id,reason.trim());toast('Expense voided and preserved in history.');},b));

  qa('[data-edit-contract-global]').forEach(b=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.editContractGlobal);b.onclick=()=>c&&openModal(contractModal(c.projectId,c));});  qa('[data-archive-contract]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.archiveContract);if(!c)return;const next=!c.archived;if(confirm(`${next?'Archive':'Restore'} agreement “${c.title||'Project agreement'}”? ${next?'It will leave the active workspace but remain stored.':''}`)){await archiveContract(c.id,next);toast(next?'Agreement archived.':'Agreement restored.');}},b));
  qa('[data-void-contract]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.voidContract);if(!c)return;const reason=prompt(`Reason for voiding “${c.title||'Project agreement'}”?`);if(!reason?.trim())return;await voidContract(c.id,reason.trim());toast('Agreement voided and preserved in history.');},b));
  qa('[data-delete-contract]').forEach(b=>b.onclick=()=>runAction(async()=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.deleteContract);if(c&&confirm('Delete this draft agreement?')){await deleteContract(c.id);toast('Draft agreement deleted.');}},b));

  qa('[data-edit-moodboard]').forEach(b=>{const m=state.workspace.moodboards.find(x=>x.id===b.dataset.editMoodboard);b.onclick=()=>m&&openModal(moodboardModal(m.projectId,m));});
  qa('[data-delete-moodboard]').forEach(b=>b.onclick=()=>runAction(async()=>{const m=state.workspace.moodboards.find(x=>x.id===b.dataset.deleteMoodboard);if(m&&confirm(`Delete moodboard “${m.title}” and its references?`)){await deleteMoodboard(m.id);toast('Moodboard deleted.');}},b));
  qa('[data-add-mood-item]').forEach(b=>b.onclick=()=>openModal(moodItemModal(b.dataset.addMoodItem)));
  qa('[data-edit-mood-item]').forEach(b=>{const item=state.workspace.moodboardItems.find(x=>x.id===b.dataset.editMoodItem);b.onclick=()=>item&&openModal(moodItemModal(item.moodboardId,item));});
  qa('[data-delete-mood-item]').forEach(b=>b.onclick=()=>runAction(async()=>{const item=state.workspace.moodboardItems.find(x=>x.id===b.dataset.deleteMoodItem);if(item&&confirm(`Remove reference “${item.caption||'reference'}”?`)){await deleteMoodboardItem(item.id);toast('Reference removed.');}},b));
  qa('[data-move-mood-item]').forEach(b=>b.onclick=()=>runAction(async()=>{const item=state.workspace.moodboardItems.find(x=>x.id===b.dataset.moveMoodItem);if(!item)return;const rows=moodItems(item.moodboardId),idx=rows.findIndex(x=>x.id===item.id),next=b.dataset.direction==='up'?idx-1:idx+1;if(next<0||next>=rows.length)return;const other=rows[next];await Promise.all([updateMoodboardItem(item.id,{sortOrder:next+1}),updateMoodboardItem(other.id,{sortOrder:idx+1})]);toast('Reference order updated.');},b));
  qa('[data-print-moodboard]').forEach(b=>b.onclick=()=>{document.body.classList.add('print-moodboard');setTimeout(()=>window.print(),100);setTimeout(()=>document.body.classList.remove('print-moodboard'),1000);});

  qa('[data-edit-preview]').forEach(b=>{const v=state.workspace.previews.find(x=>x.id===b.dataset.editPreview);b.onclick=()=>v&&openModal(previewModal(v.projectId,v));});
  qa('[data-delete-preview]').forEach(b=>b.onclick=()=>runAction(async()=>{const v=state.workspace.previews.find(x=>x.id===b.dataset.deletePreview);if(v&&confirm(`Delete preview “${v.title||'Preview'}”?`)){await deletePreview(v.id);toast('Preview deleted.');}},b));

  qa('[data-action="create-moodboard"]').forEach(b=>b.onclick=()=>openModal(moodboardModal(state.activeProjectId)));
  qa('[data-action="new-preview"]').forEach(b=>b.onclick=()=>openModal(previewModal(state.activeProjectId)));
  qa('[data-action="create-contract"]').forEach(b=>b.onclick=()=>openModal(contractModal(state.activeProjectId)));
  qa('[data-action="edit-contract"]').forEach(b=>b.onclick=()=>openModal(contractModal(state.activeProjectId,contractFor(state.activeProjectId))));
  qa('[data-action="new-invoice"]').forEach(b=>b.onclick=()=>openModal(invoiceModal(state.activeProjectId||'')));
  qa('[data-generate-handover]').forEach(b=>b.onclick=()=>{const p=projectById(b.dataset.generateHandover);if(p)openModal(handoverLinkModal(p));});
  qa('[data-copy-handover-url]').forEach(b=>b.onclick=async()=>{const url=b.dataset.copyHandoverUrl;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);else{const input=$('#handover-generated-url');input?.select();document.execCommand?.('copy');}toast('Handover link copied to clipboard.');}catch{toast('Copy the link from the field above.','error');}});
  qa('[data-preview-handover]').forEach(b=>b.onclick=()=>{const id=b.dataset.previewHandover;if(!id)return;state.modal='';state.activeProjectId=null;state.handoverProjectId=id;if(typeof history!=='undefined'&&history.pushState){history.pushState({handover:id},'',`?handover=${encodeURIComponent(id)}`);}render();});
  qa('[data-action="exit-handover"]').forEach(b=>b.onclick=()=>{state.handoverProjectId='';state.handoverProjectData=null;state.route='clients';if(typeof history!=='undefined'&&history.pushState){history.pushState({},'',`${location.pathname}#/clients`);}render();});
  qa('[data-vault-upload-project-select]').forEach(sel=>{sel.onchange=()=>{const c=clientById(sel.dataset.vaultUploadProjectSelect);if(c)openModal(clientDetail(c,sel.value));};});
  qa('[data-drive-upload-project]').forEach(input=>{input.onchange=e=>{const file=e.currentTarget.files?.[0];if(!file)return;const projectId=e.currentTarget.dataset.driveUploadProject;const modalType=e.currentTarget.dataset.driveUploadModal||'handover';const clientId=e.currentTarget.dataset.driveUploadClient||'';e.currentTarget.value='';uploadFinalAssetToDrive(projectId,file,{modalType,clientId});};});
}

function bindForms(root=document){
  const q=sel=>$(sel,root);
  q('#handover-config-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.projectId;const patch={finalAssetsUrl:String(fd.get('finalAssetsUrl')||'').trim(),assetFormat:String(fd.get('assetFormat')||'').trim(),handoverMessage:String(fd.get('handoverMessage')||'').trim()};if(BYPASS_AUTH_FOR_UI_PREVIEW){state.workspace.projects=state.workspace.projects.map(p=>p.id===id?{...p,...patch}:p);}else{await updateProject(id,patch);}const updated=projectById(id);if(updated)openModal(handoverLinkModal(updated));toast('Handover link settings saved.');},e.currentTarget.querySelector('button[type="submit"]')));
  q('#new-project-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget);let clientId=fd.get('clientId'),clientName=clientId?clientById(clientId)?.name:String(fd.get('clientName')||'').trim();if(!clientId&&!clientName)throw new Error('Enter the new client name.');const service=currentServices().find(x=>x.id===fd.get('serviceId')),pack=(state.workspace.packages.length?state.workspace.packages:starterPackages).find(x=>x.id===fd.get('packageId'));let workflow=[];if(service?.workflowTemplateId)workflow=(state.workspace.standards?.find(w=>w.id===service.workflowTemplateId)||workflowTemplates[service.workflowTemplateId])?.steps||[];else if(pack?.serviceIds?.length){const first=currentServices().find(x=>x.id===pack.serviceIds[0]);workflow=(state.workspace.standards?.find(w=>w.id===first?.workflowTemplateId)||workflowTemplates[first?.workflowTemplateId])?.steps||[];}const contractValue=Number(fd.get('contractValue')||0),isTest=isMainOwner()&&fd.get('isTest')==='on';const result=await createProject({client:clientId?null:{name:clientName||'Client',email:fd.get('clientEmail'),isTest},project:{name:fd.get('name'),type:fd.get('type'),clientId,clientName,deadline:fd.get('deadline'),currency:fd.get('currency'),commercialRoute:fd.get('commercialRoute'),contractValue,scopeLabel:fd.get('scopeLabel'),packageTemplateId:fd.get('packageId'),serviceId:fd.get('serviceId'),agreementMode:fd.get('agreementMode'),nextAction:'Review brief and production setup',isTest},workflow});clientId=result.clientId;const linked=clientById(clientId),selectedManagers=fd.getAll('managerIds'),managerIds=ownerWorkspace()?selectedManagers:[...new Set([state.authUser.uid,...selectedManagers])],workerIds=fd.getAll('workerIds');await setProjectAssignments(result.projectId,{managerIds,workerIds,clientUserIds:linked?.userIds||[]});await recordProjectActivity(result.projectId,'project_setup','Initial client and project assignments saved.',{managerIds,workerIds}).catch(()=>{});state.modal='';state.activeProjectId=null;state.route='projects';location.hash='#/projects';toast('Project created and assignments saved.');render();if(['custom_contract','uploaded_contract'].includes(fd.get('agreementMode')))setTimeout(()=>{state.activeProjectId=result.projectId;openModal(contractModal(result.projectId));},250);},e.currentTarget.querySelector('button[type="submit"]')));

  q('#edit-project-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.projectId,p=projectById(id),client=clientById(fd.get('clientId')),managerIds=fd.getAll('managerIds'),workerIds=fd.getAll('workerIds');const patch={name:fd.get('name'),clientId:client?.id||'',clientName:client?.name||'',status:fd.get('status'),deadline:fd.get('deadline'),contractValue:Number(fd.get('contractValue')||0),finalAssetsUrl:String(fd.get('finalAssetsUrl')||'').trim(),scopeLabel:fd.get('scopeLabel'),...(isMainOwner()?{isTest:fd.get('isTest')==='on'}:{})};if(BYPASS_AUTH_FOR_UI_PREVIEW){state.workspace.projects=state.workspace.projects.map(x=>x.id===id?{...x,...patch,managementUserIds:managerIds,workerIds}:x);}else{await updateProject(id,patch);await setProjectAssignments(id,{managerIds,workerIds,clientUserIds:client?.userIds||[]});await recordProjectActivity(id,'project_updated','Project details or assignments updated.',{managerIds,workerIds,clientId:client?.id||''}).catch(()=>{});}state.modal='';toast('Project and assignments updated.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#task-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.taskId||'',existing=state.workspace.tasks.find(x=>x.id===id),projectId=fd.get('projectId')||existing?.projectId,p=projectById(projectId);if(!p)throw new Error('Choose a project.');const manager=canManageProject(p),operational=existing&&existing.assigneeIds?.includes(state.authUser.uid)&&!manager,status=fd.get('status')||existing?.status||'not-started',blockedReason=String(fd.get('blockedReason')||'').trim();if(status==='blocked'&&!blockedReason)throw new Error('Add a blocked reason before marking the task blocked.');if(id){const patch=operational?{status,blockedReason,progressNote:fd.get('progressNote')||''}:{title:fd.get('title'),details:fd.get('details'),deadline:fd.get('deadline'),priority:fd.get('priority'),status,estimatedHours:Number(fd.get('estimatedHours')||0),blockedReason,assigneeIds:fd.getAll('assigneeIds')};await updateTask(id,patch);toast('Task updated.');}else{if(!manager)throw new Error('Only a project manager/owner can create tasks for this project.');await createTask({projectId,title:fd.get('title'),details:fd.get('details'),deadline:fd.get('deadline'),assigneeIds:fd.getAll('assigneeIds'),estimatedHours:Number(fd.get('estimatedHours')||1),priority:fd.get('priority'),status,blockedReason,createdBy:state.authUser.uid});toast('Task created.');}state.modal='';render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#client-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.clientId||'',data={name:fd.get('name'),email:fd.get('email'),phone:fd.get('phone'),company:fd.get('company')||fd.get('name'),...(isMainOwner()?{isTest:fd.get('isTest')==='on'}:{})};if(id){await updateClient(id,data);toast('Client updated.');}else{await createClient(data);toast('Client added.');}state.modal='';render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#service-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.serviceId||null,mode=fd.get('pricingMode'),price=Number(fd.get('price')||0);const existing=id?currentServices().find(x=>x.id===id):null;await saveService(id,{name:fd.get('name'),categoryId:fd.get('categoryId'),description:fd.get('description'),pricingMode:mode,price:mode==='starting'?0:price,startingPrice:mode==='starting'?price:0,workflowTemplateId:fd.get('workflowTemplateId'),published:fd.get('published')==='on',active:existing?.active!==false});state.modal='';toast(id?'Service updated.':'Service created.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#category-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.categoryId||'';if(id)await updateServiceCategory(id,{name:fd.get('name')});else await createServiceCategory({name:fd.get('name'),sortOrder:currentCategories().length+1});state.modal='';toast(id?'Category updated.':'Category created.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#package-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.packageId||null;const existing=id?state.workspace.packages.find(x=>x.id===id):null;await savePackageTemplate(id,{name:fd.get('name'),description:fd.get('description'),serviceIds:fd.getAll('serviceIds'),pricingMode:fd.get('pricingMode'),customPrice:Number(fd.get('customPrice')||0),published:fd.get('published')==='on',archived:Boolean(existing?.archived)});state.modal='';toast('Package template saved.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#workflow-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.workflowId||null;const steps=String(fd.get('stepsText')||'').split('\n').map(x=>x.trim()).filter(Boolean).map((line,i)=>{const [label,weight]=line.split('|');return{id:`step-${i+1}`,label:label.trim(),weight:Number((weight||'1').trim()),estimatedHours:0,status:'not-started'};});const existing=id?(state.workspace.standards||[]).find(x=>x.id===id):null;await saveWorkflowTemplate(id,{id:id||undefined,name:fd.get('name'),steps,active:existing?.active!==false});state.modal='';toast('Workflow standard saved.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#account-access-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),uid=e.currentTarget.dataset.userId,u=state.workspace.users.find(x=>x.id===uid),roles=fd.getAll('roles');if(!roles.length)throw new Error('Grant at least one role.');let defaultWorkspace=fd.get('defaultWorkspace');if(!roles.includes(defaultWorkspace))defaultWorkspace=roles[0];await updateAccountAccess(uid,{roles,defaultWorkspace,status:fd.get('status'),title:fd.get('title')});if(roles.includes('client'))await ensureClientLinkForUser(u,fd.get('clientId')||'');else if(u?.clientId)await unlinkClientUser(uid);state.modal='';toast('Roles, workspace and client link updated.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#invite-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget);await createWorkerInvite({email:fd.get('email'),requestedRole:fd.get('requestedRole')});state.modal='';toast('Invite record created. Share the portal link with the person.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#contract-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.contractId||null;const milestones=String(fd.get('milestonesText')||'').split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{const [label,amount]=line.split('|');return{label:label.trim(),amount:Number((amount||'0').trim())};});const data={projectId:fd.get('projectId'),title:fd.get('title'),value:Number(fd.get('value')||0),currency:fd.get('currency'),terms:fd.get('terms'),documentUrl:fd.get('documentUrl'),milestones,status:fd.get('status')};if(id)await updateContract(id,data);else await createContract(data);await updateProject(fd.get('projectId'),{contractValue:data.value});state.modal='';toast('Agreement saved.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  const invForm=q('#invoice-form');
  if(invForm){
    const recalcInvoice=()=>{
      const cur=invForm.querySelector('[name="currency"]')?.value||'NGN';
      const rows=[...invForm.querySelectorAll('.line-item-row')];
      let subtotal=0,hasItems=false;
      rows.forEach(row=>{
        const desc=String(row.querySelector('[name="itemDesc"]')?.value||'').trim();
        const qty=Math.max(1,Number(row.querySelector('[name="itemQty"]')?.value||1)||1);
        const price=Math.max(0,Number(row.querySelector('[name="itemPrice"]')?.value||0)||0);
        const lineTotal=qty*price;
        if(desc||price>0)hasItems=true;
        subtotal+=lineTotal;
        const totalEl=row.querySelector('.line-item-total');
        if(totalEl)totalEl.textContent=fmt(lineTotal,cur);
      });
      const discount=Math.max(0,Number(invForm.querySelector('[name="discount"]')?.value||0)||0);
      const taxRate=Math.max(0,Number(invForm.querySelector('[name="taxRate"]')?.value||0)||0);
      const taxable=Math.max(0,subtotal-discount);
      const taxAmount=Math.round((taxable*taxRate)/100);
      const grandTotal=Math.max(0,taxable+taxAmount);
      const subEl=invForm.querySelector('#invoice-calc-subtotal');if(subEl)subEl.textContent=fmt(subtotal,cur);
      const discEl=invForm.querySelector('#invoice-calc-discount');if(discEl)discEl.textContent='-'+fmt(discount,cur);
      const taxEl=invForm.querySelector('#invoice-calc-tax');if(taxEl)taxEl.textContent=fmt(taxAmount,cur);
      const totEl=invForm.querySelector('#invoice-calc-total');if(totEl)totEl.textContent=fmt(grandTotal,cur);
      const amtInput=invForm.querySelector('#invoice-amount-input');
      if(amtInput&&hasItems)amtInput.value=String(grandTotal);
    };
    const bindLineRowEvents=()=>{
      invForm.querySelectorAll('.line-item-row input').forEach(inp=>{inp.oninput=recalcInvoice;});
      invForm.querySelectorAll('[data-remove-line-item]').forEach(btn=>{btn.onclick=()=>{const rows=invForm.querySelectorAll('.line-item-row');if(rows.length<=1){rows[0].querySelector('[name="itemDesc"]').value='';rows[0].querySelector('[name="itemQty"]').value='1';rows[0].querySelector('[name="itemPrice"]').value='0';}else{btn.closest('.line-item-row')?.remove();}recalcInvoice();};});
    };
    bindLineRowEvents();
    recalcInvoice();
    invForm.querySelector('[name="discount"]')?.addEventListener('input',recalcInvoice);
    invForm.querySelector('[name="taxRate"]')?.addEventListener('input',recalcInvoice);
    invForm.querySelector('[name="currency"]')?.addEventListener('change',recalcInvoice);
    invForm.querySelector('#add-invoice-line-item')?.addEventListener('click',()=>{
      const list=invForm.querySelector('#invoice-line-items');
      const cur=invForm.querySelector('[name="currency"]')?.value||'NGN';
      list?.insertAdjacentHTML('beforeend',lineItemRowHtml({description:'',qty:1,unitPrice:0},cur));
      bindLineRowEvents();
      recalcInvoice();
      list?.lastElementChild?.querySelector('[name="itemDesc"]')?.focus();
    });
    invForm.querySelector('#invoice-quick-service')?.addEventListener('change',e=>{
      const sel=e.currentTarget,opt=sel.selectedOptions?.[0];
      if(!opt||!opt.value)return;
      const list=invForm.querySelector('#invoice-line-items'),cur=invForm.querySelector('[name="currency"]')?.value||'NGN';
      const firstRow=list?.querySelector('.line-item-row');
      const firstEmpty=firstRow&&!String(firstRow.querySelector('[name="itemDesc"]')?.value||'').trim()&&Number(firstRow.querySelector('[name="itemPrice"]')?.value||0)===0;
      if(firstEmpty){
        firstRow.querySelector('[name="itemDesc"]').value=opt.dataset.name||'';
        firstRow.querySelector('[name="itemQty"]').value='1';
        firstRow.querySelector('[name="itemPrice"]').value=String(Number(opt.dataset.price||0));
      }else{
        list?.insertAdjacentHTML('beforeend',lineItemRowHtml({description:opt.dataset.name||'',qty:1,unitPrice:Number(opt.dataset.price||0)},cur));
        bindLineRowEvents();
      }
      sel.value='';
      recalcInvoice();
    });
    invForm.addEventListener('submit',e=>runAction(async()=>{
      e.preventDefault();
      const fd=new FormData(e.currentTarget),p=projectById(fd.get('projectId')),id=e.currentTarget.dataset.invoiceId||'';
      if(!p)throw new Error('Choose a project.');
      const rows=[...invForm.querySelectorAll('.line-item-row')].map(row=>{
        const description=String(row.querySelector('[name="itemDesc"]')?.value||'').trim();
        const qty=Math.max(1,Number(row.querySelector('[name="itemQty"]')?.value||1)||1);
        const unitPrice=Math.max(0,Number(row.querySelector('[name="itemPrice"]')?.value||0)||0);
        return {description,qty,unitPrice,total:qty*unitPrice};
      }).filter(x=>x.description||x.unitPrice>0);
      const discount=Math.max(0,Number(fd.get('discount')||0));
      const taxRate=Math.max(0,Number(fd.get('taxRate')||0));
      const subtotal=rows.length?rows.reduce((s,x)=>s+x.total,0):Number(fd.get('amount')||0);
      const taxable=Math.max(0,subtotal-discount);
      const taxAmount=Math.round((taxable*taxRate)/100);
      const amount=rows.length?Math.max(0,taxable+taxAmount):Number(fd.get('amount')||0);
      const data={
        projectId:p.id,clientId:p.clientId,clientName:p.clientName,
        lineItems:rows,subtotal,discount,taxRate,taxAmount,amount,
        currency:fd.get('currency'),dueDate:fd.get('dueDate'),milestoneLabel:fd.get('milestoneLabel'),notes:fd.get('notes'),
        paymentDetails:invoicePaymentDetails({accountName:fd.get('accountName'),bank:fd.get('bank'),accountNumber:fd.get('accountNumber'),phone:fd.get('paymentPhone')}),
      };
      if(BYPASS_AUTH_FOR_UI_PREVIEW){
        if(id){
          state.workspace.invoices=state.workspace.invoices.map(x=>x.id===id?{...x,...data,balance:Math.max(0,amount-Number(x.paidAmount||0))}:x);
        }else{
          const invoiceNo=`WSC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
          state.workspace.invoices=[{id:'inv-'+Date.now(),invoiceNo,...data,paidAmount:0,balance:amount,status:'draft',clientVisible:false,createdAt:new Date().toISOString().slice(0,10)},...state.workspace.invoices];
        }
      }else{
        if(id)await updateInvoice(id,data);else await createInvoice(data);
      }
      state.modal='';toast(id?'Draft invoice & item breakdown updated.':'Draft invoice saved with itemized breakdown.');render();
    },e.currentTarget.querySelector('button[type="submit"]')));
  }
  q('#payment-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),inv=state.workspace.invoices.find(i=>i.id===e.currentTarget.dataset.invoiceId);if(!inv)throw new Error('Invoice not found.');const amount=Number(fd.get('amount')||0);if(!(amount>0))throw new Error('Enter a payment amount greater than zero.');if(amount>Number(inv.balance||0))throw new Error('Payment cannot be greater than the current invoice balance.');if(BYPASS_AUTH_FOR_UI_PREVIEW){const pay={id:'pay-'+Date.now(),invoiceId:inv.id,projectId:inv.projectId,clientId:inv.clientId,amount,currency:inv.currency||'NGN',method:fd.get('method'),reference:fd.get('reference'),evidenceUrl:fd.get('evidenceUrl'),notes:fd.get('notes'),status:'pending_verification',createdAt:new Date().toISOString().slice(0,10)};state.workspace.payments=[pay,...state.workspace.payments];}else{await submitPayment({invoiceId:inv.id,projectId:inv.projectId,clientId:inv.clientId,amount,currency:inv.currency||'NGN',method:fd.get('method'),reference:fd.get('reference'),evidenceUrl:fd.get('evidenceUrl'),notes:fd.get('notes')});}state.modal='';toast('Payment recorded and awaiting verification.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#expense-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.expenseId||'',data={item:fd.get('item'),amount:Number(fd.get('amount')||0),currency:fd.get('currency'),date:fd.get('date'),projectId:fd.get('projectId'),vendor:fd.get('vendor'),method:fd.get('method'),reference:fd.get('reference'),notes:fd.get('notes')};if(id)await updateExpense(id,data);else await createExpense(data);state.modal='';toast(id?'Draft expense updated.':'Draft expense created. Record it when confirmed.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#moodboard-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.moodboardId||'',data={projectId:fd.get('projectId'),title:fd.get('title'),description:fd.get('description')};if(id)await updateMoodboard(id,data);else await createMoodboard(data);state.modal='';toast(id?'Moodboard updated.':'Moodboard created.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#mood-item-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.itemId||'',board=state.workspace.moodboards.find(x=>x.id===fd.get('moodboardId'));if(!board)throw new Error('Moodboard not found.');const data={moodboardId:board.id,projectId:board.projectId,imageUrl:fd.get('imageUrl'),sourceUrl:fd.get('sourceUrl'),caption:fd.get('caption'),note:fd.get('note'),clientVisible:board.clientVisible===true};if(id)await updateMoodboardItem(id,data);else await addMoodboardItem({...data,sortOrder:moodItems(board.id).length+1});state.modal='';toast(id?'Reference updated.':'Reference added.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#preview-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=e.currentTarget.dataset.previewId||'',data={projectId:fd.get('projectId'),title:fd.get('title'),imageUrl:fd.get('imageUrl'),note:fd.get('note'),clientVisible:fd.get('clientVisible')==='on',watermark:true,status:'review'};if(id)await updatePreview(id,data);else await createPreview(data);state.modal='';toast(id?'Preview revised.':'Preview created.');render();},e.currentTarget.querySelector('button[type="submit"]')));

  q('#profile-photo-file')?.addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;await runAction(async()=>{const data=await compressProfileImage(file);e.target.dataset.compressed=data;const preview=q('#profile-photo-preview');if(preview)preview.innerHTML=`<img src="${data}" alt="Profile preview">`;});});
  q('#profile-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),file=q('#profile-photo-file'),compressed=file?.dataset.compressed||'',url=String(fd.get('profilePhotoUrl')||'').trim(),photo=compressed||url||state.profile?.profilePhotoUrl||'';const patch={displayName:fd.get('displayName'),phone:fd.get('phone'),company:fd.get('company'),profilePhotoUrl:photo,title:fd.get('title')};await updateUserProfile(state.authUser.uid,patch);state.profile={...state.profile,...patch};toast('Profile updated everywhere.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#studio-settings-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget);await saveStudioSettings({brandName:fd.get('brandName'),registeredCompanyName:fd.get('registeredCompanyName'),registrationNumber:fd.get('registrationNumber'),cacDocumentUrl:fd.get('cacDocumentUrl'),currency:fd.get('currency'),brandFont:'Space Grotesk'});state.settings=await getStudioSettings();toast('Company settings saved.');render();},e.currentTarget.querySelector('button[type="submit"]')));
  q('#public-request-form')?.addEventListener('submit',e=>runAction(async()=>{e.preventDefault();const fd=new FormData(e.currentTarget),service=currentServices().find(x=>x.id===fd.get('serviceId'));await submitPublicPackageRequest({name:fd.get('name'),email:fd.get('email'),business:fd.get('business'),phone:'',note:fd.get('note'),selectedAssetIds:service?[service.id]:[],selectedAssets:service?[{id:service.id,name:service.name,displayPrice:service.price||service.startingPrice||0}]:[],estimatedTotal:service?Number(service.price||service.startingPrice||0):0,currency:'NGN'});state.modal='';toast('Request sent to Wiscode Studio.');render();},e.currentTarget.querySelector('button[type="submit"]')));
}

function bind(){
  $$('[data-route]').forEach(b=>b.onclick=()=>{state.route=b.dataset.route;state.moreMenu=false;state.profileMenu=false;location.hash=`#/${state.route}`;render();});
  $$('[data-action="toggle-profile"]').forEach(b=>b.onclick=()=>{state.profileMenu=!state.profileMenu;state.moreMenu=false;render();});
  $$('[data-action="open-more"]').forEach(b=>b.onclick=()=>{state.moreMenu=true;state.profileMenu=false;render();});
  $$('[data-action="close-more"]').forEach(b=>b.onclick=()=>{state.moreMenu=false;render();});
  $$('[data-preview-role]').forEach(b=>b.onclick=()=>{state.previewRole=b.dataset.previewRole||null;state.profileMenu=false;state.route='dashboard';render();});
  $$('[data-workspace-role]').forEach(b=>b.onclick=()=>runAction(async()=>{const role=b.dataset.workspaceRole;if(!rolesOf().includes(role))return;state.workspaceRole=role;sessionStorage.setItem('studiodeskWorkspaceRole',role);state.previewRole=null;state.profileMenu=false;if(!BYPASS_AUTH_FOR_UI_PREVIEW)await updateUserProfile(state.authUser.uid,{defaultWorkspace:role});state.route='dashboard';location.hash='#/dashboard';await startWorkspace();render();},b));
  $$('[data-toggle-password]').forEach(b=>b.onclick=()=>{const input=b.parentElement?.querySelector('input');if(!input)return;const show=input.type==='password';input.type=show?'text':'password';b.textContent=show?'Hide':'Show';b.setAttribute('aria-label',show?'Hide password':'Show password');});
  $$('[data-action="signout"]').forEach(b=>b.onclick=()=>runAction(async()=>{if(!BYPASS_AUTH_FOR_UI_PREVIEW)await signOutUser();else{state.authUser=null;state.profile=null;}state.noteDrafts={};sessionStorage.removeItem('studiodeskWorkspaceRole');state.route='public';state.previewRole=null;state.workspaceRole=null;state.profileMenu=false;history.replaceState(null,'',location.pathname);render();},b));
  $$('[data-action="show-login"]').forEach(b=>b.onclick=()=>{state.route='login';location.hash='#/login';render();});
  $$('[data-action="back-public"]').forEach(b=>b.onclick=()=>{state.route='public';history.replaceState(null,'',location.pathname);render();});
  $$('[data-action="public-services"]').forEach(b=>b.onclick=()=>$('#public-services')?.scrollIntoView({behavior:'smooth'}));
  $$('[data-action="request-service"]').forEach(b=>{const service=[...state.publicServices,...currentServices()].find(x=>x.id===b.dataset.serviceId);b.onclick=()=>openModal(publicRequestModal(service));});
  $$('[data-action="client-request"]').forEach(b=>b.onclick=()=>openModal(publicRequestModal(null)));

  $$('[data-tour-prev]').forEach(b=>b.onclick=()=>{if(state.tourStep>0){state.tourStep--;render();}});
  $$('[data-tour-next]').forEach(b=>b.onclick=()=>runAction(async()=>{const requested=state.profile?.requestedRole,role=rolesOf().length?effectiveRole():(requested==='client'?'client':'worker'),key=['owner','admin'].includes(role)?'owner':role==='client'?'client':'worker',steps=onboardingByRole[key]||onboardingByRole.worker;if(state.tourStep<steps.length-1){state.tourStep++;render();return;}await markOnboardingComplete();state.profile={...state.profile,onboardingComplete:true,onboardingEligible:false};state.tourStep=0;toast('Orientation complete. StudioDesk will not show it again.');render();},b));

  $('#login-form')?.addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;runAction(async()=>{const fd=new FormData(form),email=String(fd.get('email')||'').trim();state.loginEmail=email;state.loginMessage='';if(BYPASS_AUTH_FOR_UI_PREVIEW){state.authUser={...MOCK_PREVIEW_AUTH_USER,email:email||MOCK_PREVIEW_AUTH_USER.email};state.profile={...MOCK_PREVIEW_PROFILE,email:email||MOCK_PREVIEW_PROFILE.email};state.authReady=true;state.route='dashboard';await startWorkspace();render();return;}try{await signInWithEmail(email,fd.get('password'));}catch(err){state.loginMessage=friendlyAuthError(err);render();throw err;}},form.querySelector('button[type="submit"]'));});
  $('#signup-form')?.addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;runAction(async()=>{const fd=new FormData(form);state.loginMessage='';if(fd.get('password')!==fd.get('confirmPassword'))throw new Error('Passwords do not match.');try{await registerWithEmail(fd.get('email'),fd.get('password'));}catch(err){state.loginMessage=friendlyAuthError(err);render();throw err;}state.profile=await createPendingProfile({name:fd.get('name'),email:fd.get('email'),requestedRole:fd.get('requestedRole')});await recordTermsAcceptance({termsVersion:'studio-terms-v1',scope:'portal-signup'});state.route='dashboard';state.signupMode=false;state.tourStep=0;render();},form.querySelector('button[type="submit"]'));});
  $$('[data-action="google-login"]').forEach(b=>b.onclick=()=>runAction(async()=>{state.loginMessage='';try{await signInWithGoogle();}catch(err){state.loginMessage=friendlyAuthError(err);render();throw err;}let existing=await getCurrentUserProfile().catch(()=>null);if(!existing){if(!confirm('Create a new StudioDesk account with Google and accept the current portal terms?')){await signOutUser();return;}existing=await ensureGoogleProfile({requestedRole:'worker'});await recordTermsAcceptance({termsVersion:'studio-terms-v1',scope:'google-portal-signup'});state.profile=existing;state.route='dashboard';state.tourStep=0;render();}},b));
  $$('[data-action="forgot-password"]').forEach(b=>b.onclick=()=>runAction(async()=>{const typed=$('#login-form input[name="email"]')?.value?.trim()||state.loginEmail||'';const email=typed||prompt('Enter your email address')||'';if(!email.trim()){state.loginMessage='Enter your email address in the Email field above, then click "Forgot password?".';render();return;}state.loginEmail=email.trim();try{await resetPassword(email.trim());state.loginMessage=`Password reset instructions were sent to ${email.trim()}. Check your inbox or spam folder.`;toast('Password reset email sent.');render();}catch(err){state.loginMessage=friendlyAuthError(err);render();throw err;}},b));
  $$('[data-action="create-self-profile"]').forEach(b=>b.onclick=()=>runAction(async()=>{state.profile=await createPendingProfile({name:state.authUser?.displayName||state.authUser?.email?.split('@')[0]||'New user',email:state.authUser?.email||'',requestedRole:'worker'});state.tourStep=0;await startWorkspace();render();},b));
  $$('[data-action="toggle-signup"]').forEach(b=>b.onclick=()=>{state.signupMode=!state.signupMode;state.loginMessage='';render();});

  $$('[data-action="seed-workspace"]').forEach(b=>b.onclick=()=>runAction(async()=>{await ensureWorkspaceSeed();state.settings=await getStudioSettings();toast('Editable starter catalogue created.');},b));
  $$('[data-action="open-new-project"]').forEach(b=>b.onclick=()=>openModal(newProjectModal()));
  $$('[data-action="toggle-archived-projects"]').forEach(b=>b.onclick=()=>{state.showArchivedProjects=!state.showArchivedProjects;render();});
  $$('[data-action="toggle-archived-clients"]').forEach(b=>b.onclick=()=>{state.showArchivedClients=!state.showArchivedClients;render();});
  $$('[data-action="toggle-archived-tasks"]').forEach(b=>b.onclick=()=>{state.showArchivedTasks=!state.showArchivedTasks;render();});
  $$('[data-action="toggle-archived-packages"]').forEach(b=>b.onclick=()=>{state.showArchivedPackages=!state.showArchivedPackages;render();});
  $$('[data-action="toggle-archived-contracts"]').forEach(b=>b.onclick=()=>{state.showArchivedContracts=!state.showArchivedContracts;render();});
  $$('[data-service-filter]').forEach(b=>b.onclick=()=>{state.serviceFilter=b.dataset.serviceFilter;render();});
  $$('[data-services-tab]').forEach(b=>b.onclick=()=>{state.servicesTab=b.dataset.servicesTab;render();});
  $$('[data-action="add-workflow"]').forEach(b=>b.onclick=()=>openModal(workflowModal()));
  $$('[data-action="add-service"]').forEach(b=>b.onclick=()=>openModal(serviceModal()));
  $$('[data-action="add-category"]').forEach(b=>b.onclick=()=>openModal(categoryModal()));
  $$('[data-action="new-package"]').forEach(b=>b.onclick=()=>openModal(packageModal()));
  $$('[data-action="custom-package"]').forEach(b=>b.onclick=()=>openModal(packageModal()));
  $$('[data-action="add-client"]').forEach(b=>b.onclick=()=>openModal(clientModal()));
  $$('[data-action="invite-worker"]').forEach(b=>b.onclick=()=>openModal(inviteModal()));
  $$('[data-action="new-expense"]').forEach(b=>b.onclick=()=>openModal(expenseModal()));
  $$('[data-action="service-list"]').forEach(b=>b.onclick=()=>openModal(serviceListModal()));
  $$('[data-action="finance-csv"]').forEach(b=>b.onclick=exportFinanceCSV);
  $$('[data-action="finance-report"]').forEach(b=>b.onclick=printFinanceReport);
  $$('[data-finance-period]').forEach(b=>b.onchange=()=>{state.financePeriod=b.value;render();});
  $$('[data-action="theme-light"]').forEach(b=>b.onclick=()=>{state.theme='light';localStorage.setItem('studiodeskTheme','light');render();});
  $$('[data-action="theme-dark"]').forEach(b=>b.onclick=()=>{state.theme='dark';localStorage.setItem('studiodeskTheme','dark');render();});
  $$('[data-action="enable-notifications"]').forEach(b=>b.onclick=()=>runAction(enableNotifications,b));
  $$('[data-action="test-notification"]').forEach(b=>b.onclick=()=>runAction(testNotification,b));
  $$('[data-print-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.printInvoice);if(i)openPrintDocument(i.invoiceNo||'Invoice',invoiceDoc(i));});
  $$('[data-share-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.shareInvoice);if(i)openModal(receiptShareModal(i,latestVerifiedPaymentFor(i)||null));});
  $$('[data-receipt-invoice]').forEach(b=>b.onclick=()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.receiptInvoice),pay=latestVerifiedPaymentFor(i);if(i&&pay)openModal(receiptShareModal(i,pay));else toast('No verified payment found for this invoice.','error');});
  $$('[data-copy-receipt-url]').forEach(b=>b.onclick=async()=>{const url=b.dataset.copyReceiptUrl;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);else{const input=$('#receipt-share-url');input?.select();document.execCommand?.('copy');}toast('Shareable link copied to clipboard.');}catch{toast('Copy the link from the box above.','error');}});
  $$('[data-copy-receipt-email]').forEach(b=>b.onclick=async()=>{const i=state.workspace.invoices.find(x=>x.id===b.dataset.copyReceiptEmail);if(!i)return;const pay=latestVerifiedPaymentFor(i)||null;const email=$('#receipt-client-email')?.value||'',phone=$('#receipt-client-phone')?.value||'',note=$('#receipt-email-note')?.value||'';const payload=receiptEmailPayload(i,pay,{recipientEmail:email,recipientPhone:phone,personalNote:note});const full=`Subject: ${payload.subject}\n\n${payload.body}`;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(full);toast('Itemized summary copied to clipboard.');}catch{toast('Could not copy summary text.','error');}});
  $$('[data-download-receipt-pdf]').forEach(b=>b.onclick=()=>{const id=b.dataset.downloadReceiptPdf;const i=(state.workspace.invoices||[]).find(x=>x.id===id)||state.receiptBundleData?.invoice;const pay=i?(latestVerifiedPaymentFor(i)||state.receiptBundleData?.payment||null):null;if(i&&pay)shareDocumentPdf(receiptDocumentTitle(i,pay),invoiceDoc(i,true,pay));else if(i)shareDocumentPdf(i.invoiceNo||'Invoice',invoiceDoc(i,false,null));else toast('PDF unavailable.','error');});
  $$('[data-preview-receipt-portal]').forEach(b=>b.onclick=()=>{const id=b.dataset.previewReceiptPortal;if(!id)return;state.modal='';state.activeProjectId=null;state.handoverProjectId='';state.receiptInvoiceId=id;if(typeof history!=='undefined'&&history.pushState){history.pushState({receipt:id},'',`?receipt=${encodeURIComponent(id)}`);}render();});
  $$('[data-action="exit-receipt"]').forEach(b=>b.onclick=()=>{state.receiptInvoiceId='';state.receiptBundleData=null;state.route='finance';if(typeof history!=='undefined'&&history.pushState){history.pushState({},'',`${location.pathname}#/finance`);}render();});
  $$('[data-action="print-receipt-portal"]').forEach(b=>b.onclick=()=>window.print());
  const receiptPanel=$('[data-receipt-email-panel]');
  if(receiptPanel){
    const invId=receiptPanel.dataset.receiptEmailPanel;
    const syncReceiptShareLinks=()=>{
      const inv=state.workspace.invoices.find(x=>x.id===invId);
      if(!inv)return null;
      const pay=latestVerifiedPaymentFor(inv)||null;
      const to=$('#receipt-client-email',receiptPanel)?.value||'';
      const phone=$('#receipt-client-phone',receiptPanel)?.value||'';
      const note=$('#receipt-email-note',receiptPanel)?.value||'';
      const payload=receiptEmailPayload(inv,pay,{recipientEmail:to,recipientPhone:phone,personalNote:note});
      const gmailBtn=$('#receipt-gmail-btn',receiptPanel);
      const whatsappBtn=$('#receipt-whatsapp-btn',receiptPanel);
      const mailtoBtn=$('#receipt-mailto-btn',receiptPanel);
      if(gmailBtn)gmailBtn.href=payload.gmailHref;
      if(whatsappBtn)whatsappBtn.href=payload.whatsappHref;
      if(mailtoBtn)mailtoBtn.href=payload.mailtoHref;
      return {inv,pay,payload,to:String(to).trim(),phone:String(phone).trim(),note:String(note).trim()};
    };
    const markReceiptShared=(recipientLabel)=>{
      const nowIso=new Date().toISOString();
      state.workspace.invoices=state.workspace.invoices.map(x=>x.id===invId?{...x,receiptSentTo:recipientLabel,receiptSentAt:nowIso}:x);
      if(!BYPASS_AUTH_FOR_UI_PREVIEW){recordReceiptSent(invId,recipientLabel).catch(()=>{});}
    };
    $('#receipt-client-email',receiptPanel)?.addEventListener('input',syncReceiptShareLinks);
    $('#receipt-client-phone',receiptPanel)?.addEventListener('input',syncReceiptShareLinks);
    $('#receipt-email-note',receiptPanel)?.addEventListener('input',syncReceiptShareLinks);
    $$('[data-send-receipt-channel]',receiptPanel).forEach(link=>link.addEventListener('click',()=>{
      const ctx=syncReceiptShareLinks();
      if(!ctx)return;
      const channel=link.dataset.sendReceiptChannel;
      if(channel==='whatsapp'){
        markReceiptShared(ctx.phone||'WhatsApp');
        toast(ctx.phone?`Opening WhatsApp for ${ctx.phone}.`:'Opening WhatsApp share sheet.');
      }else if(channel==='gmail'){
        markReceiptShared(ctx.to||'Gmail');
        toast(ctx.to?`Opening Gmail compose for ${ctx.to}.`:'Opening Gmail compose.');
      }else{
        markReceiptShared(ctx.to||'Mail App');
        toast(ctx.to?`Opening mail app for ${ctx.to}.`:'Opening mail app.');
      }
    }));
  }
  $$('[data-print-contract]').forEach(b=>b.onclick=()=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.printContract);if(c)openPrintDocument(c.title||'Project Agreement',contractDoc(c));});
  $$('[data-share-contract]').forEach(b=>b.onclick=()=>{const c=state.workspace.contracts.find(x=>x.id===b.dataset.shareContract);if(c)shareDocumentPdf(c.title||'Project Agreement',contractDoc(c));});
  $$('[data-action="reload-app"]').forEach(b=>b.onclick=()=>location.reload());
  $$('[data-action="global-contract"]').forEach(b=>{b.onclick=()=>{const p=projects().find(canManageProject)||projects()[0];p?openModal(contractModal(p.id)):toast('Create a project first.','error');};});
  $$('[data-action="print-card"]').forEach(b=>b.onclick=()=>window.print());

  $$('[data-approve-user]').forEach(b=>b.onclick=()=>runAction(async()=>{const uid=b.dataset.approveUser,u=state.workspace.users.find(x=>x.id===uid),roles=$$(`[data-role-box="${uid}"]`).filter(x=>x.checked).map(x=>x.value);if(!roles.length)throw new Error('Grant at least one role.');const clientId=$(`[data-client-link="${uid}"]`)?.value||'';await approveUser(uid,{roles,defaultWorkspace:roles[0]});if(roles.includes('client'))await ensureClientLinkForUser(u,clientId);toast('Account approved. Roles remain editable.');},b));
  $$('[data-reject-user]').forEach(b=>b.onclick=()=>runAction(async()=>{if(confirm('Reject this account request?')){await rejectUser(b.dataset.rejectUser);toast('Account rejected.');}},b));
  $$('[data-worker-card]').forEach(b=>{const u=state.workspace.users.find(x=>x.id===b.dataset.workerCard);b.onclick=()=>u&&openModal(workerCardModal(u));});
  $$('[data-manage-account]').forEach(b=>{const u=state.workspace.users.find(x=>x.id===b.dataset.manageAccount);b.onclick=()=>u&&openModal(accountAccessModal(u));});

  $$('[data-action="remove-profile-photo"]').forEach(b=>b.onclick=()=>runAction(async()=>{if(!confirm('Remove your current profile picture?'))return;await updateUserProfile(state.authUser.uid,{profilePhotoUrl:''});state.profile={...state.profile,profilePhotoUrl:''};toast('Profile picture removed.');render();},b));
  $$('[data-action="cleanup-test-data"]').forEach(b=>b.onclick=()=>runAction(async()=>{if(!isMainOwner())return;const phrase=prompt('This permanently deletes records explicitly marked as test data and their linked records. Type DELETE TEST DATA to continue.');if(phrase!=='DELETE TEST DATA')return;const result=await cleanupTestData();toast(`Deleted ${result.projects} test project(s), ${result.related} linked record(s), and ${result.clients} unused test client(s).`);render();},b));

  $('#service-list-form')?.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(e.currentTarget),ids=fd.getAll('serviceIds'),items=ids.map(id=>currentServices().find(x=>x.id===id)).filter(Boolean);if(!items.length)return toast('Select at least one service.','error');const total=items.reduce((sum,x)=>sum+Number(x.price||0),0),body=`<div class="box"><strong>Prepared for:</strong> ${esc(fd.get('clientName')||'Client')}<br><strong>Notes:</strong> ${esc(fd.get('notes')||'')}</div><table><tr><th>Service</th><th>Description</th><th>Price</th></tr>${items.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.description||'')}</td><td>${fmt(x.price||0,x.currency||'NGN')}</td></tr>`).join('')}</table><p class="total">Estimated total: <strong>${fmt(total)}</strong></p>`;openPrintDocument('Service List / Order Form',body);});
  bindShared(document);
  bindForms(document);
}
function bindModal(){
  const layer=$('.project-layer');
  if(!layer)return;
  bindShared(layer);
  $$('[data-project-tab]',layer).forEach(b=>b.onclick=()=>{const p=projectById(state.activeProjectId);$$('[data-project-tab]',layer).forEach(x=>x.classList.toggle('active',x===b));const body=$('#project-tab-body',layer);if(!body||!p)return;const tab=b.dataset.projectTab;state.activeProjectTab=tab;body.innerHTML=tab==='tasks'?projectTasksTab(p):tab==='moodboard'?projectMoodboardTab(p):tab==='commercial'?projectCommercialTab(p):tab==='notes'?projectNotesTab(p):projectOverviewTab(p,tasksFor(p.id),contractFor(p.id),invoicesFor(p.id),invoicesFor(p.id).reduce((sum,i)=>sum+Number(i.paidAmount||0),0));bindShared(body);});
}
function registrationTrainingView(){const requested=state.profile?.requestedRole;const role=rolesOf().length?effectiveRole():(requested==='client'?'client':'worker');const key=['owner','admin'].includes(role)?'owner':role==='client'?'client':'worker',steps=onboardingByRole[key]||onboardingByRole.worker,i=Math.min(state.tourStep,steps.length-1),step=steps[i];return `<div class="registration-tour-stage"><div class="registration-tour-card">${logo('large')}<span class="eyebrow">First-time StudioDesk orientation</span><div class="tour-counter">${i+1} / ${steps.length}</div><h1>${esc(step[1])}</h1><p>${esc(step[2])}</p><div class="tour-progress"><span style="width:${((i+1)/steps.length)*100}%"></span></div><div class="button-row"><button class="glass-button" data-tour-prev ${i===0?'disabled':''}>Previous</button><button class="primary-button liquid-action" data-tour-next>${i===steps.length-1?'Finish orientation':'Continue'}</button></div><small>This orientation appears once when an account is newly registered. It has no replay section afterward.</small></div></div>`;}
function startTraining(){state.tourStep=0;render();}
async function startWorkspace(){if(BYPASS_AUTH_FOR_UI_PREVIEW){state.settings=state.settings||MOCK_PREVIEW_SETTINGS;if(!state.workspace.projects.length)state.workspace=createMockPreviewWorkspace();return;}if(state.workspaceUnsub){try{state.workspaceUnsub()}catch{}state.workspaceUnsub=null;}state.workspace=emptyWorkspace();if(!state.authUser||state.authUser.isAnonymous||!state.profile)return;state.settings=await getStudioSettings().catch(()=>null);if(isOwner())state.workspaceUnsub=await subscribeOwnerWorkspace(data=>{state.workspace={...state.workspace,...data};render();});else{const role=actualRole(),scopedProfile={...state.profile,role,roles:[role],defaultWorkspace:role};state.workspaceUnsub=await subscribeRoleWorkspace(scopedProfile,data=>{state.workspace={...state.workspace,...data};render();});}}
async function resolveHandoverPortal(projectId){
  if(!projectId)return;
  if(projectById(projectId)){state.handoverLoading=false;render();return;}
  if(BYPASS_AUTH_FOR_UI_PREVIEW){state.handoverLoading=false;render();return;}
  state.handoverLoading=true;render();
  try{state.handoverProjectData=await getHandoverProject(projectId);}catch{state.handoverProjectData=null;}
  finally{state.handoverLoading=false;render();}
}
async function resolveReceiptPortal(invoiceId){
  if(!invoiceId)return;
  if((state.workspace.invoices||[]).some(x=>x.id===invoiceId)){state.receiptLoading=false;render();return;}
  if(BYPASS_AUTH_FOR_UI_PREVIEW){state.receiptLoading=false;render();return;}
  state.receiptLoading=true;render();
  try{state.receiptBundleData=await getReceiptBundle(invoiceId);}catch{state.receiptBundleData=null;}
  finally{state.receiptLoading=false;render();}
}
async function bootstrap(){
  if(typeof window!=='undefined'){
    window.addEventListener('popstate',()=>{
      state.handoverProjectId=getHandoverParam();
      state.receiptInvoiceId=getReceiptParam();
      if(state.handoverProjectId)resolveHandoverPortal(state.handoverProjectId);
      else if(state.receiptInvoiceId)resolveReceiptPortal(state.receiptInvoiceId);
      else render();
    });
  }
  state.handoverProjectId=getHandoverParam();
  state.receiptInvoiceId=getReceiptParam();
  if(BYPASS_AUTH_FOR_UI_PREVIEW){
    state.connection={ready:true,mode:'preview',label:'UI Preview Mode'};
    state.authUser=MOCK_PREVIEW_AUTH_USER;
    state.profile=MOCK_PREVIEW_PROFILE;
    state.authReady=true;
    state.settings=MOCK_PREVIEW_SETTINGS;
    state.workspace=createMockPreviewWorkspace();
    if(['','public','login'].includes(state.route))state.route='dashboard';
    render();
    return;
  }
  if(state.handoverProjectId){
    await resolveHandoverPortal(state.handoverProjectId);
    return;
  }
  if(state.receiptInvoiceId){
    await resolveReceiptPortal(state.receiptInvoiceId);
    return;
  }
  state.connection=await firebaseConnectionStatus();

  await watchAuth(async user=>{
    if(state.profileUnsub){try{state.profileUnsub()}catch{}state.profileUnsub=null;}
    state.authUser=user;state.profile=null;state.profileLoadError=null;state.workspaceRole=null;state.authReady=true;state.tourStep=0;
    if(user&&!user.isAnonymous){
      try{state.profile=await getCurrentUserProfile();state.profileLoadError=null;}catch(err){console.error('Profile load failed',err);state.profile=null;state.profileLoadError=err||new Error('Could not reach Firestore');}
      const saved=sessionStorage.getItem('studiodeskWorkspaceRole');
      if(saved&&rolesOf(state.profile).includes(saved))state.workspaceRole=saved;else sessionStorage.removeItem('studiodeskWorkspaceRole');
      if(state.profile?.status==='active'&&['','public','login'].includes(state.route))state.route='dashboard';
    }
    await startWorkspace();render();
    if(user&&!user.isAnonymous){
      state.profileUnsub=await subscribeCurrentUserProfile(async next=>{
        const before=JSON.stringify({roles:rolesOf(state.profile),status:state.profile?.status||'',clientId:state.profile?.clientId||'',defaultWorkspace:state.profile?.defaultWorkspace||''});
        const after=JSON.stringify({roles:rolesOf(next),status:next?.status||'',clientId:next?.clientId||'',defaultWorkspace:next?.defaultWorkspace||''});
        state.profile=next;
        if(state.workspaceRole&&!rolesOf(next).includes(state.workspaceRole)){state.workspaceRole=null;sessionStorage.removeItem('studiodeskWorkspaceRole');}
        if(before!==after)await startWorkspace();
        render();
      });
    }
  });
}
bootstrap().catch(err=>{console.error(err);state.authReady=true;state.connection={ready:false,label:'Connection error'};state.loginMessage=err?.message||'StudioDesk could not start.';render();});


