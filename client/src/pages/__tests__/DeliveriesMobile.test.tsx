import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ManifestMobileCard } from '../../components/deliveries/ManifestMobileCard';
import { Delivery } from '../../types';

describe('Deliveries Mobile Components (ManifestMobileCard)', () => {
  const mockDelivery: Delivery = {
    id: 'del-101',
    orderReference: 'ORD-7890',
    status: 'READY',
    priority: 'Urgent',
    customer: {
      name: 'Aditi Rao',
      phone: '+91 98765 43210',
    },
    address: {
      street: '124 Infocity Avenue',
      city: 'Bhubaneswar',
      zone: 'Patia (Z-1)',
    },
    weightKg: 4.5,
    volumeM3: 0.02,
    timeWindow: {
      start: '10:00',
      end: '13:00',
    },
  };

  it('renders consignment details cleanly with touch targets and sentence-case badges', () => {
    const handleToggle = vi.fn();
    const handleView = vi.fn();

    render(
      <ManifestMobileCard
        delivery={mockDelivery}
        isSelected={false}
        onToggleSelect={handleToggle}
        onViewConsignment={handleView}
      />
    );

    expect(screen.getByText('ORD-7890')).toBeInTheDocument();
    expect(screen.getByText('Aditi Rao')).toBeInTheDocument();
    expect(screen.getByText('124 Infocity Avenue')).toBeInTheDocument();
    expect(screen.getByText('Patia (Z-1)')).toBeInTheDocument();
    expect(screen.getByText('4.5 kg')).toBeInTheDocument();
    expect(screen.getByText('10:00 - 13:00')).toBeInTheDocument();
    expect(screen.getByText('Urgent')).toBeInTheDocument();
  });

  it('toggles selection when checkbox area is tapped', () => {
    const handleToggle = vi.fn();
    const handleView = vi.fn();

    render(
      <ManifestMobileCard
        delivery={mockDelivery}
        isSelected={false}
        onToggleSelect={handleToggle}
        onViewConsignment={handleView}
      />
    );

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(handleToggle).toHaveBeenCalledWith('del-101');
  });

  it('triggers view consignment callback when card body is tapped', () => {
    const handleToggle = vi.fn();
    const handleView = vi.fn();

    render(
      <ManifestMobileCard
        delivery={mockDelivery}
        isSelected={false}
        onToggleSelect={handleToggle}
        onViewConsignment={handleView}
      />
    );

    fireEvent.click(screen.getByText('Details'));
    expect(handleView).toHaveBeenCalledWith(mockDelivery);
  });
});
