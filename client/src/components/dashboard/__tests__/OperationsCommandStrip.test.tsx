import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OperationsCommandStrip } from '../OperationsCommandStrip';

describe('OperationsCommandStrip Unslopping & Design System Compliance', () => {
  const mockMetrics = {
    totalDeliveries: 142,
    activeDeliveries: 38,
    completedDeliveries: 94,
    failedDeliveries: 2,
    onTimeDeliveryRate: 97.4,
    activeDriversCount: 12,
    totalVehicles: 16,
    availableVehicles: 4,
    totalFleetUtilization: 75.0,
  };

  const mockOperational = {
    activeRoutes: 8,
    activeBatches: 5,
    unassignedDeliveries: 8,
    totalDistanceSavedKm: 124.6,
    fuelSavedInr: 3420,
    fuelSavedLitres: 34.2,
    energySavedKwh: 14.5,
    actualDistanceDrivenKm: 420.5,
    actualFuelUsedLitres: 48.0,
  };

  const renderStrip = () =>
    render(
      <MemoryRouter>
        <OperationsCommandStrip metrics={mockMetrics} operational={mockOperational} />
      </MemoryRouter>
    );

  it('renders metric labels in clean sentence case without uppercase tracked text', () => {
    renderStrip();

    // Verify sentence-case labels per D-05
    expect(screen.getByText('Consignments today')).toBeInTheDocument();
    expect(screen.getByText('Active dispatches')).toBeInTheDocument();
    expect(screen.getByText('Fleet capacity')).toBeInTheDocument();
    expect(screen.getByText('Fuel & distance saved')).toBeInTheDocument();

    // Verify uppercase or legacy Title Case labels are NOT present
    expect(screen.queryByText('CONSIGNMENTS TODAY')).not.toBeInTheDocument();
    expect(screen.queryByText('Consignments Today')).not.toBeInTheDocument();
    expect(screen.queryByText('ACTIVE DISPATCHES')).not.toBeInTheDocument();
    expect(screen.queryByText('Active Dispatches')).not.toBeInTheDocument();
    expect(screen.queryByText('FLEET AVAILABILITY')).not.toBeInTheDocument();
    expect(screen.queryByText('Fleet Availability')).not.toBeInTheDocument();
  });

  it('renders primary metric values with font-mono, tabular-nums, and restrained semibold weight', () => {
    renderStrip();

    const totalCount = screen.getByText('142');
    expect(totalCount).toBeInTheDocument();
    expect(totalCount.className).toContain('font-mono');
    expect(totalCount.className).toContain('tabular-nums');
    expect(totalCount.className).toContain('text-2xl');
    expect(totalCount.className).toContain('font-semibold');
    // Ensure heavy font-bold (700/800) is eliminated per D-06
    expect(totalCount.className).not.toContain('font-bold');
  });

  it('observes concentric nested border-radius geometry and 4px rhythm', () => {
    const { container } = renderStrip();

    // Card containers should have rounded-xl and p-4
    const cards = container.querySelectorAll('a.panel-card');
    expect(cards.length).toBe(4);
    cards.forEach((card) => {
      expect(card.className).toContain('rounded-xl');
      expect(card.className).toContain('p-4');
    });

    // Icon containers should have w-7 h-7 rounded-md (6px) matching R_inner = R_outer - padding
    const iconBoxes = container.querySelectorAll('.w-7.h-7');
    expect(iconBoxes.length).toBe(4);
    iconBoxes.forEach((box) => {
      expect(box.className).toContain('rounded-md');
    });
  });

  it('renders Lucide icons with uniform strokeWidth={1.5}', () => {
    const { container } = renderStrip();

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    icons.forEach((icon) => {
      // In SVG DOM, stroke-width attribute is set to 1.5
      expect(icon.getAttribute('stroke-width')).toBe('1.5');
    });
  });

  it('renders appropriate destination navigation links', () => {
    renderStrip();

    expect(screen.getByRole('link', { name: /Consignments today/i })).toHaveAttribute('href', '/admin/deliveries');
    expect(screen.getByRole('link', { name: /Active dispatches/i })).toHaveAttribute('href', '/admin/batches');
    expect(screen.getByRole('link', { name: /Fleet capacity/i })).toHaveAttribute('href', '/admin/fleets');
    expect(screen.getByRole('link', { name: /Fuel & distance saved/i })).toHaveAttribute('href', '/admin/optimizer');
  });
});
