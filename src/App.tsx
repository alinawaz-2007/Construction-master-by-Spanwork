import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { ModuleId, ProjectState } from './types/construction';
import {
  createFreshSampleState,
  loadProjectState,
  saveProjectState,
  validateProjectBackupJson,
} from './utils/storage';
import { downloadTextFile } from './utils/csv';
import { HomeHub } from './components/HomeHub';
import { ConfirmModal } from './components/ConfirmModal';
import { OverviewModule } from './components/modules/OverviewModule';
import { BlueprintsModule } from './components/modules/BlueprintsModule';
import { RfisSubmittalsModule } from './components/modules/RfisSubmittalsModule';
import { ScheduleModule } from './components/modules/ScheduleModule';
import { DailyLogsModule } from './components/modules/DailyLogsModule';
import { BudgetModule } from './components/modules/BudgetModule';
import { QualitySafetyModule } from './components/modules/QualitySafetyModule';
import { SubcontractorsModule } from './components/modules/SubcontractorsModule';

export default function App() {
  const [state, setState] = useState<ProjectState>(() => loadProjectState());
  const [activeModule, setActiveModule] = useState<ModuleId | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateState = (updater: (prev: ProjectState) => ProjectState) => {
    setState((prev) => {
      const next = updater(prev);
      const res = saveProjectState(next);
      if (!res.ok && res.error) {
        showToast('error', res.error);
      }
      return next;
    });
  };

  const handleExportFullBackup = () => {
    const filename = `${state.project.projectCode || 'construction-master'}-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    downloadTextFile(filename, JSON.stringify(state, null, 2), 'application/json;charset=utf-8;');
    showToast('success', `Exported full project backup (${filename}).`);
  };

  const handleImportBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const validation = validateProjectBackupJson(text);
      if (!validation.valid || !validation.data) {
        showToast('error', validation.error || 'Invalid backup file.');
        return;
      }
      setState(validation.data);
      saveProjectState(validation.data);
      showToast('success', `Restored project "${validation.data.project.projectName}" from JSON backup.`);
    };
    reader.onerror = () => {
      showToast('error', 'Failed to read the selected JSON backup file.');
    };
    reader.readAsText(file);
  };

  const handleConfirmResetSample = () => {
    const fresh = createFreshSampleState();
    setState(fresh);
    saveProjectState(fresh);
    setResetModalOpen(false);
    showToast('success', 'Reset project to Margalla Commercial Plaza - Phase 1 sample data.');
  };

  const renderActiveModule = () => {
    switch (activeModule) {
      case 'overview':
        return (
          <OverviewModule
            state={state}
            onUpdateProject={(project) => updateState((prev) => ({ ...prev, project }))}
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'blueprints':
        return (
          <BlueprintsModule
            state={state}
            onUpdateBlueprints={(blueprints, blueprintPins) =>
              updateState((prev) => ({ ...prev, blueprints, blueprintPins }))
            }
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'rfis':
        return (
          <RfisSubmittalsModule
            state={state}
            onUpdateRfis={(rfis) => updateState((prev) => ({ ...prev, rfis }))}
            onUpdateSubmittals={(submittals) => updateState((prev) => ({ ...prev, submittals }))}
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'schedule':
        return (
          <ScheduleModule
            state={state}
            onUpdateTasks={(scheduleTasks) =>
              updateState((prev) => ({ ...prev, scheduleTasks }))
            }
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'dailyLogs':
        return (
          <DailyLogsModule
            state={state}
            onUpdateLogs={(dailyLogs) => updateState((prev) => ({ ...prev, dailyLogs }))}
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'budget':
        return (
          <BudgetModule
            state={state}
            onUpdateBudget={(costLedger, changeOrders) =>
              updateState((prev) => ({ ...prev, costLedger, changeOrders }))
            }
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'qualitySafety':
        return (
          <QualitySafetyModule
            state={state}
            onUpdateQualitySafety={(punchItems, toolboxTalks, safetyRecords) =>
              updateState((prev) => ({
                ...prev,
                punchItems,
                toolboxTalks,
                safetyRecords,
              }))
            }
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      case 'subcontractors':
        return (
          <SubcontractorsModule
            state={state}
            onUpdateSubcontractors={(subcontractors) =>
              updateState((prev) => ({ ...prev, subcontractors }))
            }
            onUpdatePunchItems={(punchItems) =>
              updateState((prev) => ({ ...prev, punchItems }))
            }
            onBackToMenu={() => setActiveModule(null)}
            onSelectModule={(id) => setActiveModule(id)}
          />
        );
      default:
        return (
          <HomeHub
            state={state}
            onOpenModule={(id) => setActiveModule(id)}
            onExportBackup={handleExportFullBackup}
            onImportBackupFile={handleImportBackupFile}
            onRequestResetSample={() => setResetModalOpen(true)}
          />
        );
    }
  };

  return (
    <>
      {renderActiveModule()}

      <ConfirmModal
        open={resetModalOpen}
        title="Reset to Sample Project Data?"
        description="This will replace your current edits, uploaded blueprints, photos, and logs in localStorage with the default Margalla Commercial Plaza - Phase 1 sample dataset."
        confirmLabel="Reset Sample Data"
        destructive
        onConfirm={handleConfirmResetSample}
        onCancel={() => setResetModalOpen(false)}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-md border px-4 py-3 text-sm font-semibold shadow-lg print:hidden ${
            toast.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-500 hover:text-slate-900"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
