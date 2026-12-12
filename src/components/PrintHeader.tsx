import React from 'react';
import { ProjectMetadata } from '../types/construction';

interface PrintHeaderProps {
  project: ProjectMetadata;
  reportTitle: string;
  subtitle?: string;
}

export const PrintHeader: React.FC<PrintHeaderProps> = ({
  project,
  reportTitle,
  subtitle,
}) => {
  const printedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  return (
    <div className="hidden print:block mb-6 border-b-2 border-slate-900 pb-4">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-xs font-bold tracking-wider text-amber-700">
            CONSTRUCTION MASTER BY SPANWORK · FIELD REPORT
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{reportTitle}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
        </div>
        <div className="text-right text-xs text-slate-600 tabular-nums">
          <div className="font-bold text-slate-900">{project.projectName}</div>
          <div>Code: {project.projectCode}</div>
          <div>Printed: {printedDate}</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-4 border-t border-slate-200 pt-2 text-xs text-slate-700">
        <div>
          <span className="font-semibold text-slate-900">Site: </span>
          {project.siteLocation}
        </div>
        <div>
          <span className="font-semibold text-slate-900">Client: </span>
          {project.client}
        </div>
        <div>
          <span className="font-semibold text-slate-900">PM: </span>
          {project.projectManager}
        </div>
        <div>
          <span className="font-semibold text-slate-900">Superintendent: </span>
          {project.superintendent}
        </div>
      </div>
    </div>
  );
};
