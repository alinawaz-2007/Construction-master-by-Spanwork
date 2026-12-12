import { ProjectState } from '../types/construction';
import { INITIAL_PROJECT_STATE } from '../data/sampleData';

export const STORAGE_KEY = 'cm_spanwork_project_v1';

export function createFreshSampleState(): ProjectState {
  return JSON.parse(JSON.stringify(INITIAL_PROJECT_STATE)) as ProjectState;
}

export function loadProjectState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createFreshSampleState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<ProjectState>;
    if (!parsed || !parsed.project || !Array.isArray(parsed.rfis)) {
      return createFreshSampleState();
    }
    // Merge with defaults for any newly added arrays (e.g. subcontractors)
    const defaults = createFreshSampleState();
    return {
      ...defaults,
      ...parsed,
      project: { ...defaults.project, ...parsed.project },
      blueprints: Array.isArray(parsed.blueprints) ? parsed.blueprints : defaults.blueprints,
      blueprintPins: Array.isArray(parsed.blueprintPins) ? parsed.blueprintPins : defaults.blueprintPins,
      rfis: Array.isArray(parsed.rfis) ? parsed.rfis : defaults.rfis,
      submittals: Array.isArray(parsed.submittals) ? parsed.submittals : defaults.submittals,
      scheduleTasks: Array.isArray(parsed.scheduleTasks) ? parsed.scheduleTasks : defaults.scheduleTasks,
      dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : defaults.dailyLogs,
      costLedger: Array.isArray(parsed.costLedger) ? parsed.costLedger : defaults.costLedger,
      changeOrders: Array.isArray(parsed.changeOrders) ? parsed.changeOrders : defaults.changeOrders,
      punchItems: Array.isArray(parsed.punchItems) ? parsed.punchItems : defaults.punchItems,
      toolboxTalks: Array.isArray(parsed.toolboxTalks) ? parsed.toolboxTalks : defaults.toolboxTalks,
      safetyRecords: Array.isArray(parsed.safetyRecords) ? parsed.safetyRecords : defaults.safetyRecords,
      subcontractors: Array.isArray(parsed.subcontractors) ? parsed.subcontractors : defaults.subcontractors,
    };
  } catch {
    return createFreshSampleState();
  }
}

export function saveProjectState(state: ProjectState): { ok: boolean; error?: string } {
  try {
    const updated: ProjectState = {
      ...state,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save to browser storage (quota exceeded).',
    };
  }
}

export function validateProjectBackupJson(rawText: string): {
  valid: boolean;
  data?: ProjectState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'File does not contain a JSON object.' };
    }
    const project = parsed.project as Record<string, unknown> | undefined;
    if (!project || typeof project.projectName !== 'string') {
      return { valid: false, error: 'Missing required "project.projectName" field.' };
    }
    const requiredArrays = [
      'blueprints',
      'blueprintPins',
      'rfis',
      'submittals',
      'scheduleTasks',
      'dailyLogs',
      'costLedger',
      'changeOrders',
      'punchItems',
      'toolboxTalks',
      'safetyRecords',
    ];
    for (const key of requiredArrays) {
      if (!Array.isArray(parsed[key])) {
        return { valid: false, error: `Invalid backup format: "${key}" must be an array.` };
      }
    }
    const defaults = createFreshSampleState();
    const validated: ProjectState = {
      ...defaults,
      ...(parsed as unknown as ProjectState),
      subcontractors: Array.isArray(parsed.subcontractors)
        ? (parsed.subcontractors as ProjectState['subcontractors'])
        : [],
    };
    return { valid: true, data: validated };
  } catch {
    return { valid: false, error: 'Invalid JSON syntax. Please select a valid Construction Master backup file.' };
  }
}

export interface ProjectKpis {
  schedulePercent: number;
  delayedTasksCount: number;
  originalBudget: number;
  approvedChangeOrdersTotal: number;
  pendingChangeOrdersTotal: number;
  revisedBudget: number;
  totalCommitted: number;
  totalActualSpend: number;
  remainingBudget: number;
  budgetVariance: number;
  openRfisCount: number;
  pendingSubmittalsCount: number;
  openPunchCount: number;
  criticalHighPunchCount: number;
  safetyScore: number;
  openSafetyIssuesCount: number;
  incidentsCount: number;
  toolboxTalksCount: number;
  activeSubcontractorsCount: number;
  expiringOrExpiredInsuranceCount: number;
}

export function getInsuranceStatus(expiryDateStr: string): {
  status: 'Valid' | 'Expiring Soon' | 'Expired';
  daysRemaining: number;
} {
  if (!expiryDateStr) return { status: 'Expired', daysRemaining: -999 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr + 'T00:00:00');
  if (Number.isNaN(exp.getTime())) return { status: 'Expired', daysRemaining: -999 };
  const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { status: 'Expired', daysRemaining: diffDays };
  if (diffDays <= 30) return { status: 'Expiring Soon', daysRemaining: diffDays };
  return { status: 'Valid', daysRemaining: diffDays };
}

export function computeProjectKpis(state: ProjectState): ProjectKpis {
  const tasks = state.scheduleTasks;
  const totalDuration = tasks.reduce((sum, t) => sum + Math.max(1, t.durationDays), 0);
  const schedulePercent =
    tasks.length === 0
      ? 0
      : Math.round(
          tasks.reduce((sum, t) => sum + t.percentComplete * Math.max(1, t.durationDays), 0) /
            totalDuration
        );
  const delayedTasksCount = tasks.filter((t) => t.delayed).length;

  const originalBudget = state.costLedger.reduce((sum, item) => sum + (Number(item.originalBudget) || 0), 0);
  const totalCommitted = state.costLedger.reduce((sum, item) => sum + (Number(item.committedCost) || 0), 0);
  const totalActualSpend = state.costLedger.reduce((sum, item) => sum + (Number(item.actualSpend) || 0), 0);

  const approvedChangeOrdersTotal = state.changeOrders
    .filter((co) => co.status === 'Approved')
    .reduce((sum, co) => sum + (Number(co.costImpact) || 0), 0);

  const pendingChangeOrdersTotal = state.changeOrders
    .filter((co) => co.status === 'Pending')
    .reduce((sum, co) => sum + (Number(co.costImpact) || 0), 0);

  const revisedBudget = originalBudget + approvedChangeOrdersTotal;
  const remainingBudget = revisedBudget - totalActualSpend;
  const budgetVariance = revisedBudget - totalCommitted;

  const openRfisCount = state.rfis.filter((r) => r.status === 'Open' || r.status === 'Pending Response').length;
  const pendingSubmittalsCount = state.submittals.filter(
    (s) => s.status === 'Pending' || s.status === 'Revise & Resubmit'
  ).length;

  const openPunchCount = state.punchItems.filter((p) => p.status !== 'Closed').length;
  const criticalHighPunchCount = state.punchItems.filter(
    (p) => p.status !== 'Closed' && (p.priority === 'High' || p.priority === 'Critical')
  ).length;

  const openSafetyIssuesCount = state.safetyRecords.filter((s) => s.status === 'Open').length;
  const incidentsCount = state.safetyRecords.filter((s) => s.type === 'Incident').length;
  const criticalSafetyCount = state.safetyRecords.filter(
    (s) => s.status === 'Open' && s.result === 'Critical'
  ).length;
  // Transparent Safety Score formula: 100 baseline - 15 per incident - 10 per open critical - 5 per open action item + 2 per toolbox talk (capped 100)
  const rawSafetyScore =
    100 -
    incidentsCount * 15 -
    criticalSafetyCount * 10 -
    openSafetyIssuesCount * 5 +
    Math.min(10, state.toolboxTalks.length * 2);
  const safetyScore = Math.max(0, Math.min(100, rawSafetyScore));

  const activeSubcontractorsCount = state.subcontractors.filter((s) => s.status === 'Active').length;
  const expiringOrExpiredInsuranceCount = state.subcontractors.filter((s) => {
    const ins = getInsuranceStatus(s.insuranceExpiry);
    return ins.status === 'Expired' || ins.status === 'Expiring Soon';
  }).length;

  return {
    schedulePercent,
    delayedTasksCount,
    originalBudget,
    approvedChangeOrdersTotal,
    pendingChangeOrdersTotal,
    revisedBudget,
    totalCommitted,
    totalActualSpend,
    remainingBudget,
    budgetVariance,
    openRfisCount,
    pendingSubmittalsCount,
    openPunchCount,
    criticalHighPunchCount,
    safetyScore,
    openSafetyIssuesCount,
    incidentsCount,
    toolboxTalksCount: state.toolboxTalks.length,
    activeSubcontractorsCount,
    expiringOrExpiredInsuranceCount,
  };
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(abs);
  return amount < 0 ? `-${formatted}` : formatted;
}

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Resizes an uploaded image file so localStorage persistence remains fast and safe.
 */
export function resizeImageFileToDataUrl(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
