import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BatchMobileCard } from '../../components/batches/BatchMobileCard';
import { DeliveryBatch } from '../../types';

describe('Batches Mobile Components (BatchMobileCard)', () => {
  const mockBatch: DeliveryBatch = {
    id: 'batch-202',
    code: 'BAT-202',
    name: 'Patia Morning Wave',
    date: '2026-11-30',
    shift: 'Shift A (08:00 - 17:00)',
    status: 'READY',
    deliveryIds: ['del-1', 'del-2', 'del-3'],
    vehicleIds: [{ id: 'veh-1', vehicleId: 'OD02-EV-101', makeModel: 'Tata Ace EV' } as any],
    driverIds: [{ id: 'drv-1', userId: { name: 'Rajesh Kumar' } } as any],
    metrics: {
      totalDeliveries: 18,
      totalWeightKg: 125.4,
      totalVolumeM3: 1.2,
      estimatedDistanceKm: 28.5,
      estimatedDurationMinutes: 140,
    },
  };

  it('renders batch code, metrics, vehicle, and driver allocation clearly on mobile', () => {
    const handleManage = vi.fn();
    const handleEdit = vi.fn();
    const handleDuplicate = vi.fn();
    const handleExport = vi.fn();
    const handleDelete = vi.fn();

    render(
      <BatchMobileCard
        batch={mockBatch}
        onOpenManageDeliveries={handleManage}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onExportCsv={handleExport}
        onDelete={handleDelete}
      />
    );

    expect(screen.getByText('BAT-202')).toBeInTheDocument();
    expect(screen.getByText('Patia Morning Wave')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
    expect(screen.getByText('125.4 kg')).toBeInTheDocument();
    expect(screen.getByText('OD02-EV-101')).toBeInTheDocument();
    expect(screen.getByText('Rajesh Kumar')).toBeInTheDocument();
  });

  it('triggers Deliveries modal when Deliveries button is clicked', () => {
    const handleManage = vi.fn();
    const handleEdit = vi.fn();
    const handleDuplicate = vi.fn();
    const handleExport = vi.fn();
    const handleDelete = vi.fn();

    render(
      <BatchMobileCard
        batch={mockBatch}
        onOpenManageDeliveries={handleManage}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onExportCsv={handleExport}
        onDelete={handleDelete}
      />
    );

    fireEvent.click(screen.getByText(/Deliveries \(18\)/i));
    expect(handleManage).toHaveBeenCalledWith(mockBatch);
  });

  it('triggers edit callback when edit button is tapped', () => {
    const handleManage = vi.fn();
    const handleEdit = vi.fn();
    const handleDuplicate = vi.fn();
    const handleExport = vi.fn();
    const handleDelete = vi.fn();

    render(
      <BatchMobileCard
        batch={mockBatch}
        onOpenManageDeliveries={handleManage}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onExportCsv={handleExport}
        onDelete={handleDelete}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Edit Batch BAT-202/i }));
    expect(handleEdit).toHaveBeenCalledWith(mockBatch);
  });
});
