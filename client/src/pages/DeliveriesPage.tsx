import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminHeader } from '../components/layout/AdminHeader';
import { ManifestTable } from '../components/deliveries/ManifestTable';
import { ManifestMobileCard } from '../components/deliveries/ManifestMobileCard';
import { BatchComposerPanel } from '../components/deliveries/BatchComposerPanel';
import { CsvImportModal } from '../components/deliveries/CsvImportModal';
import {
  ConsignmentDrawer,
  PRESET_DELIVERY_ZONES,
  validateConsignmentForm,
} from '../components/deliveries/ConsignmentDrawer';
import {
  ManifestFeedbackStack,
  ManifestFeedbackItem,
} from '../components/deliveries/ManifestFeedbackStack';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { DeliveriesApi, FleetApi } from '../api/client';
import { Delivery, DeliveryPriority, Vehicle, Driver } from '../types';
import { mountRealtimeSocket } from '../utils/socketClient';
import { useRealtimeCatchup } from '../hooks/useRealtimeCatchup';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  UploadCloud,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Trash2,
  Filter,
} from 'lucide-react';

export const DeliveriesPage: React.FC = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [popups, setPopups] = useState<ManifestFeedbackItem[]>([]);
  const isMountedRef = useRef(true);

  const pushPopup = useCallback((item: Omit<ManifestFeedbackItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setPopups((prev) => [...prev, { ...item, id }].slice(-5));
  }, []);

  const dismissPopup = useCallback((id: string) => {
    setPopups((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('READY');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Modals & Drawers state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [bulkDeleteError, setBulkDeleteError] = useState<string | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isBatchComposerOpen, setIsBatchComposerOpen] = useState(false);
  const [isNewConsignmentModalOpen, setIsNewConsignmentModalOpen] = useState(false);
  const [inspectingDelivery, setInspectingDelivery] = useState<Delivery | null>(null);

  // New Consignment Form State
  const [newOrderRef, setNewOrderRef] = useState(`DEL-${Math.floor(1000 + Math.random() * 9000)}`);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newZone, setNewZone] = useState('Patia (Z-1)');
  const [newPostalCode, setNewPostalCode] = useState('751024');
  const [newWeight, setNewWeight] = useState('5.0');
  const [newVolume, setNewVolume] = useState('0.01');
  const [newServiceDuration, setNewServiceDuration] = useState('10');
  const [newPriority, setNewPriority] = useState<DeliveryPriority>('Standard');
  const [newTimeWindowStart, setNewTimeWindowStart] = useState('09:00');
  const [newTimeWindowEnd, setNewTimeWindowEnd] = useState('17:00');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleOpenNewModal = () => {
    setNewOrderRef(`DEL-${Math.floor(1000 + Math.random() * 9000)}`);
    setCreateError(null);
    setIsNewConsignmentModalOpen(true);
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params: Record<string, any> = {};
      if (search) params.search = search;
      if (selectedZone !== 'ALL') params.zone = selectedZone;
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (selectedPriority !== 'ALL') params.priority = selectedPriority;

      const [delivRes, vehRes, drivRes] = await Promise.all([
        DeliveriesApi.list(params),
        FleetApi.getVehicles(),
        FleetApi.getDrivers(),
      ]);

      if (isMountedRef.current) {
        const fetchedDeliveries = delivRes.data.deliveries || [];
        setDeliveries(fetchedDeliveries);
        setVehicles(vehRes.data.vehicles || []);
        setDrivers(drivRes.data.drivers || []);
        setInspectingDelivery((prev) =>
          prev ? fetchedDeliveries.find((d) => d.id === prev.id) || prev : null
        );
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        console.error('Failed to fetch manifest data:', err);
        pushPopup({
          variant: 'error',
          badge: 'SYNC ERROR',
          title: 'Manifest Refresh Failed',
          message:
            err?.friendlyMessage ||
            err?.response?.data?.error?.message ||
            err?.message ||
            'Unable to refresh delivery manifest data.',
        });
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedZone, selectedStatus, selectedPriority]);

  // Multi-device catchup across mobile screen wake, tab switches, and network reconnects
  useRealtimeCatchup(() => {
    if (isMountedRef.current) {
      fetchData();
    }
  });

  // Real-time synchronization across devices and demo sessions
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    return mountRealtimeSocket(token, (socket) => {
      const onRefresh = () => {
        if (isMountedRef.current) {
          fetchData();
        }
      };

      socket.on('delivery:created', onRefresh);
      socket.on('delivery:updated', onRefresh);
      socket.on('delivery:deleted', onRefresh);
      socket.on('deliveries:updated', onRefresh);
      socket.on('deliveries:reassigned', onRefresh);
      socket.on('batch:created', onRefresh);
      socket.on('batch:updated', onRefresh);
      socket.on('batch:deleted', onRefresh);
      socket.on('demo:seeded', onRefresh);
      socket.on('demo:deleted', onRefresh);
      socket.on('route:dispatched', onRefresh);
      socket.on('route:cancelled', onRefresh);

      return () => {
        socket.off('delivery:created', onRefresh);
        socket.off('delivery:updated', onRefresh);
        socket.off('delivery:deleted', onRefresh);
        socket.off('deliveries:updated', onRefresh);
        socket.off('deliveries:reassigned', onRefresh);
        socket.off('batch:created', onRefresh);
        socket.off('batch:updated', onRefresh);
        socket.off('batch:deleted', onRefresh);
        socket.off('demo:seeded', onRefresh);
        socket.off('demo:deleted', onRefresh);
        socket.off('route:dispatched', onRefresh);
        socket.off('route:cancelled', onRefresh);
      };
    });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (ids: string[]) => {
    setSelectedIds(ids);
  };

  const handleCreateConsignment = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error, payload } = validateConsignmentForm(
      {
        orderReference: newOrderRef,
        customerName: newCustName,
        customerPhone: newCustPhone,
        street: newStreet,
        zone: newZone,
        postalCode: newPostalCode,
        weightKg: newWeight,
        volumeM3: newVolume,
        serviceDurationMinutes: newServiceDuration,
        priority: newPriority,
        timeWindowStart: newTimeWindowStart,
        timeWindowEnd: newTimeWindowEnd,
      },
      { requireOrderReference: true }
    );

    if (error || !payload) {
      setCreateError(error || 'Please check all required fields.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      await DeliveriesApi.create({
        ...payload,
        status: 'READY',
      });
      pushPopup({
        variant: 'success',
        badge: 'CONSIGNMENT CREATED',
        title: `Consignment ${payload.orderReference} Registered`,
        message: `Added to Bhubaneswar manifest queue for ${payload.customer?.name || 'consignee'}.`,
        meta: [
          { label: 'Order Ref', value: payload.orderReference || newOrderRef },
          { label: 'Customer', value: payload.customer?.name || 'N/A' },
          { label: 'Zone', value: payload.address?.zone || newZone },
          { label: 'Weight', value: `${(payload.weightKg ?? 0).toFixed(1)} kg` },
        ],
      });
      setIsNewConsignmentModalOpen(false);
      setNewOrderRef(`DEL-${Math.floor(1000 + Math.random() * 9000)}`);
      setNewCustName('');
      setNewCustPhone('');
      setNewStreet('');
      setNewPostalCode('751024');
      setNewWeight('5.0');
      setNewVolume('0.01');
      setNewServiceDuration('10');
      setNewTimeWindowStart('09:00');
      setNewTimeWindowEnd('17:00');
      setCreateError(null);
      fetchData();
    } catch (e: any) {
      const code = e.response?.data?.error?.code || e.response?.data?.code;
      const msg = e.friendlyMessage || e.response?.data?.error?.message || e.message || 'Failed to create consignment';
      setCreateError(msg);
      pushPopup({
        variant: 'error',
        badge: code ? `CONFLICT ${code}` : 'CREATE FAILED',
        title: 'Consignment Creation Failed',
        message: msg,
        meta: [{ label: 'Order Ref', value: newOrderRef.trim().toUpperCase() || 'N/A' }],
      });
      console.error('Failed to create consignment:', e);
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsBulkDeleting(true);
    setBulkDeleteError(null);
    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) => DeliveriesApi.delete(id))
      );

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      if (succeeded > 0) {
        pushPopup({
          variant: 'success',
          badge: 'CONSIGNMENTS DELETED',
          title: `Deleted ${succeeded} Consignment${succeeded === 1 ? '' : 's'}`,
          message:
            failed > 0
              ? `Successfully removed ${succeeded} consignments. ${failed} failed to delete.`
              : `Successfully removed ${succeeded} consignments from the manifest queue.`,
          meta: [
            { label: 'Deleted', value: `${succeeded}` },
            ...(failed > 0 ? [{ label: 'Failed', value: `${failed}` }] : []),
          ],
        });
      }

      if (failed > 0 && succeeded === 0) {
        const errorMsg = 'Failed to delete selected consignments.';
        setBulkDeleteError(errorMsg);
        pushPopup({
          variant: 'error',
          badge: 'BULK DELETE FAILED',
          title: 'Bulk Deletion Failed',
          message: `Failed to delete all ${failed} selected consignments.`,
        });
        return;
      }

      setSelectedIds([]);
      setIsBulkDeleteModalOpen(false);
      fetchData();
    } catch (err: any) {
      const msg = err?.friendlyMessage || err?.message || 'Bulk deletion failed';
      setBulkDeleteError(msg);
      pushPopup({
        variant: 'error',
        badge: 'BULK DELETE ERROR',
        title: 'Bulk Deletion Failed',
        message: msg,
      });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header */}
      <AdminHeader
        title="Delivery Manifest Management"
        subtitle="Master Waybill & Consignment Inventory"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<UploadCloud className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />}
              onClick={() => setIsCsvModalOpen(true)}
            >
              Import CSV manifest
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" strokeWidth={1.5} />}
              onClick={handleOpenNewModal}
            >
              New consignment
            </Button>
          </div>
        }
      />

      {/* Filter and Action Bar */}
      <div className="p-3.5 bg-surface-lowest dark:bg-obsidian-900 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 flex flex-col gap-3 shrink-0">
        {/* Top: Segmented Status Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'ALL', label: 'All consignments' },
            { id: 'READY', label: 'Ready' },
            { id: 'ASSIGNED', label: 'Assigned' },
            { id: 'OUT_FOR_DELIVERY', label: 'In transit' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'FAILED', label: 'Exceptions' },
          ].map((tab) => {
            const isActive = selectedStatus === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedStatus(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-surface-low dark:bg-obsidian-850 text-on-surface-variant dark:text-zinc-400 hover:text-on-surface dark:hover:text-white border border-outline-variant/40 dark:border-obsidian-750'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Bottom: Search and Auxiliary Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-2.5 border-t border-outline-variant/40 dark:border-obsidian-750">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, address..."
              leftIcon={<Search className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />}
              className="w-full rounded-md"
            />
            <Button type="submit" size="sm" variant="outline" className="hidden sm:inline-flex">
              Search
            </Button>
          </form>

          {/* Mobile Filter Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
            className="md:hidden flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/60 dark:border-obsidian-750 text-xs font-medium text-on-surface"
          >
            <Filter className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
            <span>Filters</span>
            {((selectedZone !== 'ALL' ? 1 : 0) + (selectedPriority !== 'ALL' ? 1 : 0)) > 0 && (
              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-bold">
                {(selectedZone !== 'ALL' ? 1 : 0) + (selectedPriority !== 'ALL' ? 1 : 0)}
              </span>
            )}
          </button>

          {/* Desktop Dropdown Filters */}
          <div className="hidden md:flex items-center gap-2 flex-wrap">
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="text-xs rounded-md border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850 px-3 py-1.5 text-on-surface dark:text-zinc-200 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All zones</option>
              <option value="Patia (Z-1)">Patia (Z-1)</option>
              <option value="Jaydev Vihar (Z-2)">Jaydev Vihar (Z-2)</option>
              <option value="Saheed Nagar (Z-3)">Saheed Nagar (Z-3)</option>
              <option value="Khandagiri (Z-4)">Khandagiri (Z-4)</option>
              <option value="Chandrasekharpur">Chandrasekharpur</option>
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="text-xs rounded-md border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850 px-3 py-1.5 text-on-surface dark:text-zinc-200 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All priorities</option>
              <option value="Standard">Standard</option>
              <option value="Urgent">Urgent</option>
              <option value="Cold Chain">Cold Chain</option>
            </select>

            <Button
              size="sm"
              variant="ghost"
              onClick={fetchData}
              title="Reload manifest"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} strokeWidth={1.5} />}
            >
              Reload
            </Button>
          </div>
        </div>

        {/* Mobile Filter Sheet Drawer */}
        {isMobileFilterOpen && (
          <div className="md:hidden pt-3 border-t border-outline-variant/40 dark:border-obsidian-750 grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-medium text-on-surface-variant block mb-1">Zone</label>
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="w-full text-xs rounded-lg border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850 px-2.5 py-2 text-on-surface font-medium focus:outline-none"
              >
                <option value="ALL">All zones</option>
                <option value="Patia (Z-1)">Patia (Z-1)</option>
                <option value="Jaydev Vihar (Z-2)">Jaydev Vihar (Z-2)</option>
                <option value="Saheed Nagar (Z-3)">Saheed Nagar (Z-3)</option>
                <option value="Khandagiri (Z-4)">Khandagiri (Z-4)</option>
                <option value="Chandrasekharpur">Chandrasekharpur</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-medium text-on-surface-variant block mb-1">Priority</label>
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="w-full text-xs rounded-lg border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850 px-2.5 py-2 text-on-surface font-medium focus:outline-none"
              >
                <option value="ALL">All priorities</option>
                <option value="Standard">Standard</option>
                <option value="Urgent">Urgent</option>
                <option value="Cold Chain">Cold Chain</option>
              </select>
            </div>
            <div className="col-span-2 flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedZone('ALL');
                  setSelectedPriority('ALL');
                }}
                className="text-xs text-on-surface-variant hover:text-on-surface"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manifest Data Display: Cards on Mobile, Table on Desktop */}
      <div className="flex-1 min-h-0">
        {isLoading && deliveries.length === 0 ? (
          <div className="h-64 flex items-center justify-center bg-surface-lowest dark:bg-obsidian-900 rounded-xl border border-outline-variant/60 dark:border-obsidian-750">
            <Loader2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 animate-spin" strokeWidth={1.5} />
          </div>
        ) : (
          isMobile ? (
            /* Mobile Touch Card List View */
            <div className="flex flex-col gap-2.5 pb-20">
              {/* Mobile Sticky Bulk Selection Bar */}
              {selectedIds.length > 0 && (
                <div className="sticky top-0 z-20 bg-surface-lowest dark:bg-obsidian-900 p-2.5 rounded-xl border border-emerald-500/40 shadow-md flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {selectedIds.length} selected
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="primary"
                      className="text-xs py-1"
                      onClick={() => setIsBatchComposerOpen(true)}
                    >
                      Compose ({selectedIds.length})
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      className="text-xs py-1"
                      onClick={() => {
                        setBulkDeleteError(null);
                        setIsBulkDeleteModalOpen(true);
                      }}
                    >
                      Delete
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs py-1"
                      onClick={() => setSelectedIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              )}

              {deliveries.length === 0 ? (
                <div className="p-8 text-center bg-surface-lowest dark:bg-obsidian-900 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 text-on-surface-variant text-xs">
                  No consignments found for the selected filter.
                </div>
              ) : (
                deliveries.map((delivery) => (
                  <ManifestMobileCard
                    key={delivery.id}
                    delivery={delivery}
                    isSelected={selectedIds.includes(delivery.id)}
                    onToggleSelect={handleToggleSelect}
                    onViewConsignment={(d) => setInspectingDelivery(d)}
                  />
                ))
              )}
            </div>
          ) : (
            /* Desktop Table View */
            <div className="h-full">
              <ManifestTable
                deliveries={deliveries}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                onViewConsignment={(d) => setInspectingDelivery(d)}
                onOpenBatchComposer={() => setIsBatchComposerOpen(true)}
                onDeleteSelected={() => {
                  setBulkDeleteError(null);
                  setIsBulkDeleteModalOpen(true);
                }}
              />
            </div>
          )
        )}
      </div>

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImportSuccess={({ validCount, fileName }) => {
          pushPopup({
            variant: 'success',
            badge: 'CSV IMPORTED',
            title: `Imported ${validCount} Consignment${validCount === 1 ? '' : 's'}`,
            message: fileName
              ? `Manifest "${fileName}" committed to Bhubaneswar dispatch inventory.`
              : 'CSV manifest committed to Bhubaneswar dispatch inventory.',
            meta: [
              { label: 'Consignments', value: `${validCount} imported` },
              ...(fileName ? [{ label: 'Source File', value: fileName }] : []),
            ],
          });
          fetchData();
        }}
        onImportError={(message) => {
          pushPopup({
            variant: 'error',
            badge: 'CSV IMPORT FAILED',
            title: 'CSV Import Failed',
            message,
          });
        }}
      />

      {/* Batch Composer Panel */}
      <BatchComposerPanel
        isOpen={isBatchComposerOpen}
        onClose={() => setIsBatchComposerOpen(false)}
        selectedDeliveries={deliveries.filter((d) => selectedIds.includes(d.id))}
        vehicles={vehicles}
        drivers={drivers}
        onBatchCreated={({ batch, deliveryCount, totalWeightKg }) => {
          setSelectedIds([]);
          pushPopup({
            variant: 'success',
            badge: 'BATCH CREATED',
            title: `Batch ${batch.code} Created`,
            message: `${batch.name} queued with ${deliveryCount} consignment${deliveryCount === 1 ? '' : 's'} (${totalWeightKg.toFixed(1)} kg).`,
            meta: [
              { label: 'Batch Code', value: batch.code },
              { label: 'Stops & Load', value: `${deliveryCount} stops • ${totalWeightKg.toFixed(1)} kg` },
              { label: 'Status', value: batch.status || 'READY' },
            ],
            actionLabel: 'Open Batches',
            onAction: () => navigate('/admin/batches'),
          });
          fetchData();
        }}
        onBatchError={({ title, message, code, meta }) => {
          pushPopup({
            variant: 'error',
            badge: code ? `CONFLICT ${code}` : 'BATCH CONFLICT',
            title: title || 'Cannot Create Batch',
            message,
            meta,
          });
        }}
      />

      {/* Consignment Waybill Inspector Drawer */}
      <ConsignmentDrawer
        delivery={inspectingDelivery}
        isOpen={Boolean(inspectingDelivery)}
        onClose={() => setInspectingDelivery(null)}
        onStatusChanged={fetchData}
        onConsignmentDeleted={(orderReference) => {
          if (inspectingDelivery) {
            setSelectedIds((prev) => prev.filter((id) => id !== inspectingDelivery.id));
          }
          pushPopup({
            variant: 'success',
            badge: 'CONSIGNMENT DELETED',
            title: `Deleted ${orderReference}`,
            message: `Consignment ${orderReference} has been removed from the manifest queue.`,
            meta: [{ label: 'Order Ref', value: orderReference }],
          });
          fetchData();
        }}
        onFeedback={(fb) => pushPopup(fb)}
      />

      {/* New Consignment Modal */}
      <Modal
        isOpen={isNewConsignmentModalOpen}
        onClose={() => setIsNewConsignmentModalOpen(false)}
        title="Register New Delivery Consignment"
        subtitle="Individual parcel induction into Bhubaneswar logistics queue"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsNewConsignmentModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreateConsignment} isLoading={isCreating}>
              Create Consignment
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateConsignment} className="space-y-4">
          {createError && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-md text-red-700 dark:text-red-300 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{createError}</span>
            </div>
          )}
          <Input
            label="Order Reference / Waybill #"
            value={newOrderRef}
            onChange={(e) => setNewOrderRef(e.target.value)}
            required
            className="font-mono"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Customer Name"
              value={newCustName}
              onChange={(e) => setNewCustName(e.target.value)}
              placeholder="e.g. Alok Mohapatra"
              required
            />
            <Input
              label="Customer Phone"
              value={newCustPhone}
              onChange={(e) => setNewCustPhone(e.target.value)}
              placeholder="+91 94370 12345"
              required
            />
          </div>
          <Input
            label="Street Address"
            value={newStreet}
            onChange={(e) => setNewStreet(e.target.value)}
            placeholder="Plot 104, Infocity Avenue"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Zone
              </label>
              <select
                value={newZone}
                onChange={(e) => setNewZone(e.target.value)}
                className="w-full h-9 text-xs rounded-xl border border-outline-variant/60 bg-surface-lowest px-3 text-on-surface"
              >
                {PRESET_DELIVERY_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Postal Code (6 digits)"
              value={newPostalCode}
              onChange={(e) => setNewPostalCode(e.target.value)}
              pattern="\d{6}"
              maxLength={6}
              placeholder="751024"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Weight (kg)"
              type="number"
              min={0.1}
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              required
            />
            <Input
              label="Volume (m³)"
              type="number"
              min={0}
              step="0.001"
              value={newVolume}
              onChange={(e) => setNewVolume(e.target.value)}
              required
            />
            <Input
              label="Service (min)"
              type="number"
              min={1}
              step="1"
              value={newServiceDuration}
              onChange={(e) => setNewServiceDuration(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Priority
              </label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as DeliveryPriority)}
                className="w-full h-9 text-xs rounded-xl border border-outline-variant/60 bg-surface-lowest px-3 text-on-surface"
              >
                <option value="Standard">Standard</option>
                <option value="Urgent">Urgent</option>
                <option value="Cold Chain">Cold Chain</option>
              </select>
            </div>
            <Input
              label="Window Start"
              type="time"
              value={newTimeWindowStart}
              onChange={(e) => setNewTimeWindowStart(e.target.value)}
              required
            />
            <Input
              label="Window End"
              type="time"
              value={newTimeWindowEnd}
              onChange={(e) => setNewTimeWindowEnd(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Bulk Delete Confirmation Modal */}
      <Modal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => !isBulkDeleting && setIsBulkDeleteModalOpen(false)}
        title="Confirm Bulk Deletion"
        subtitle={`Permanently remove ${selectedIds.length} consignment${selectedIds.length === 1 ? '' : 's'} from manifest`}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setIsBulkDeleteModalOpen(false)}
              disabled={isBulkDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmBulkDelete}
              isLoading={isBulkDeleting}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              Delete {selectedIds.length} Consignment{selectedIds.length === 1 ? '' : 's'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {bulkDeleteError && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-md text-red-700 dark:text-red-300 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{bulkDeleteError}</span>
            </div>
          )}
          <p className="text-sm text-on-surface">
            Are you sure you want to permanently delete{' '}
            <strong className="text-red-600 font-semibold">{selectedIds.length}</strong> selected delivery consignment{selectedIds.length === 1 ? '' : 's'} from the manifest queue?
          </p>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-700 dark:text-amber-300">
            <strong>Warning:</strong> This action is irreversible. Deleted consignments cannot be recovered or restored to active delivery routes.
          </div>
        </div>
      </Modal>

      {/* Industrial Carbon & Zinc Visual Feedback Stack */}
      <ManifestFeedbackStack items={popups} onDismiss={dismissPopup} />
    </div>
  );
};
