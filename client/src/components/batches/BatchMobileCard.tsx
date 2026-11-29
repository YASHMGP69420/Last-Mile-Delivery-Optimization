import React from 'react';
import { DeliveryBatch } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { DeleteWithUndoButton } from '../common/DeleteWithUndoButton';
import {
  Layers,
  MapPin,
  Clock,
  Package,
  Truck,
  User,
  Edit,
  Copy,
  Download,
  Calendar,
} from 'lucide-react';

interface BatchMobileCardProps {
  batch: DeliveryBatch;
  onOpenManageDeliveries: (batch: DeliveryBatch) => void;
  onEdit: (batch: DeliveryBatch) => void;
  onDuplicate: (batchId: string) => void;
  onExportCsv: (batchId: string) => void;
  onDelete: (batchId: string) => void;
}

export const BatchMobileCard: React.FC<BatchMobileCardProps> = ({
  batch,
  onOpenManageDeliveries,
  onEdit,
  onDuplicate,
  onExportCsv,
  onDelete,
}) => {
  const deliveryCount = batch.metrics?.totalDeliveries || batch.deliveryIds?.length || 0;
  const payloadKg = batch.metrics?.totalWeightKg ? batch.metrics.totalWeightKg.toFixed(1) : '0.0';

  const firstVeh = batch.vehicleIds && batch.vehicleIds.length > 0 ? batch.vehicleIds[0] : null;
  const vehicleLabel = firstVeh
    ? typeof firstVeh === 'object'
      ? (firstVeh as any)?.vehicleId || (firstVeh as any)?.makeModel || 'Vehicle allocated'
      : 'Vehicle allocated'
    : 'No vehicle';

  const firstDrv = batch.driverIds && batch.driverIds.length > 0 ? batch.driverIds[0] : null;
  const driverLabel = firstDrv
    ? typeof firstDrv === 'object'
      ? (firstDrv as any)?.userId?.name || (firstDrv as any)?.licenseNumber || 'Driver allocated'
      : 'Driver allocated'
    : 'No driver';

  return (
    <div className="rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 p-3.5 shadow-xs space-y-3">
      {/* Top Row: Code, Status, and Date */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-on-surface">
              {batch.code}
            </span>
            <span className="text-xs text-on-surface-variant font-medium">
              {batch.name}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-on-surface-variant mt-0.5">
            <Calendar className="w-3 h-3 text-on-surface-variant/70" strokeWidth={1.5} />
            <span>{new Date(batch.date).toLocaleDateString()}</span>
            <span>•</span>
            <span className="truncate max-w-[150px]">{batch.shift}</span>
          </div>
        </div>
        <StatusBadge status={batch.status} />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/30 dark:border-obsidian-800">
          <span className="text-[10px] text-on-surface-variant block font-medium">Deliveries</span>
          <span className="font-mono tabular-nums font-semibold text-xs sm:text-sm text-on-surface">
            {deliveryCount}
          </span>
        </div>
        <div className="p-2 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/30 dark:border-obsidian-800">
          <span className="text-[10px] text-on-surface-variant block font-medium">Payload</span>
          <span className="font-mono tabular-nums font-semibold text-xs sm:text-sm text-on-surface">
            {payloadKg} kg
          </span>
        </div>
        <div className="p-2 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/30 dark:border-obsidian-800">
          <span className="text-[10px] text-on-surface-variant block font-medium">Vehicles</span>
          <span className="font-mono tabular-nums font-semibold text-xs sm:text-sm text-on-surface">
            {batch.vehicleIds?.length || 0}
          </span>
        </div>
      </div>

      {/* Assigned Resources */}
      <div className="p-2.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 truncate max-w-[48%]">
          <Truck className="w-3.5 h-3.5 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          <span className="truncate font-mono text-[11px] text-on-surface font-medium">
            {vehicleLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5 truncate max-w-[48%]">
          <User className="w-3.5 h-3.5 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          <span className="truncate text-[11px] text-on-surface font-medium">
            {driverLabel}
          </span>
        </div>
      </div>

      {/* Action Buttons Toolbar */}
      <div className="flex items-center justify-between pt-2 border-t border-outline-variant/40 dark:border-obsidian-750">
        <button
          onClick={() => onOpenManageDeliveries(batch)}
          className="px-3 py-1.5 rounded-lg bg-surface-low dark:bg-obsidian-850 hover:bg-surface-container text-on-surface flex items-center gap-1.5 text-xs font-medium border border-outline-variant/60 dark:border-obsidian-750 transition-colors"
        >
          <Package className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
          <span>Deliveries ({deliveryCount})</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(batch)}
            className="p-1.5 rounded-md hover:bg-surface-low dark:hover:bg-obsidian-850 text-on-surface-variant transition-colors"
            title="Edit Batch"
            aria-label={`Edit Batch ${batch.code}`}
          >
            <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => onDuplicate(batch.id)}
            className="p-1.5 rounded-md hover:bg-surface-low dark:hover:bg-obsidian-850 text-on-surface-variant transition-colors"
            title="Duplicate Batch"
            aria-label={`Duplicate Batch ${batch.code}`}
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => onExportCsv(batch.id)}
            className="p-1.5 rounded-md hover:bg-surface-low dark:hover:bg-obsidian-850 text-on-surface-variant transition-colors"
            title="Export CSV"
            aria-label={`Export CSV for Batch ${batch.code}`}
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <DeleteWithUndoButton
            variant="icon"
            title="Delete Batch"
            itemDescription={`Batch ${batch.code}`}
            onDelete={() => onDelete(batch.id)}
          />
        </div>
      </div>
    </div>
  );
};
