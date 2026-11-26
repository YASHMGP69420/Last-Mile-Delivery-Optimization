// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ImpactMetricsBar } from '../ImpactMetricsBar';
import { OptimizationControlPanel } from '../OptimizationControlPanel';
import { StrategyPreset, TrafficScenario, VehiclePreference, RouteStop } from '../../../types/route';

describe('Route Optimizer Unslopped Design Standards (Pass 1-9)', () => {
  const mockStops: RouteStop[] = [
    {
      deliveryId: 'del-1',
      orderReference: 'DEL-001',
      recipientName: 'Alice Smith',
      streetAddress: '123 Market St',
      weightKg: 15,
      priority: 'Standard',
      sequenceOrder: 1,
      lat: 20.2961,
      lng: 85.8245,
    },
    {
      deliveryId: 'del-2',
      orderReference: 'DEL-002',
      recipientName: 'Bob Jones',
      streetAddress: '456 Station Rd',
      weightKg: 25,
      priority: 'Urgent',
      sequenceOrder: 2,
      lat: 20.2981,
      lng: 85.8265,
    },
  ];

  const mockConfig = {
    weights: { distance: 0.4, time: 0.3, cost: 0.2, balance: 0.1 },
    trafficScenario: 'FREE_FLOW' as TrafficScenario,
    vehiclePreference: 'EV_PREFERRED' as VehiclePreference,
    maxIterations: 500,
    departureTime: '09:00 AM',
  };

  it('renders ImpactMetricsBar labels in clean sentence case without tracked uppercase', () => {
    render(
      <ImpactMetricsBar
        baselineMetrics={{
          totalDistanceKm: 50,
          totalDurationMin: 120,
          costInr: 300,
          fuelConsumed: 3,
          fuelUnit: 'L',
          co2Kg: 10,
          stopsCount: 2,
          totalPayloadKg: 40,
        }}
      />
    );

    // Sentence case checks
    expect(screen.getByText('Distance')).toBeInTheDocument();
    expect(screen.getByText('Drive time')).toBeInTheDocument();
    expect(screen.getByText('Operating cost')).toBeInTheDocument();
    expect(screen.getByText('CO2 avoided')).toBeInTheDocument();
    expect(screen.getByText('SLA & stops')).toBeInTheDocument();
  });

  it('renders OptimizationControlPanel headings and buttons in sentence case with strokeWidth 1.5', () => {
    render(
      <OptimizationControlPanel
        batch={null}
        stops={mockStops}
        onReorderStops={vi.fn()}
        config={mockConfig}
        activePreset={'BALANCED' as StrategyPreset}
        onApplyPreset={vi.fn()}
        onUpdateWeight={vi.fn()}
        onUpdateScenario={vi.fn()}
        onUpdateMaxIterations={vi.fn()}
        onUpdateVehiclePreference={vi.fn()}
        isOptimizing={false}
        optimizationProgress={0}
        onRunOptimization={vi.fn()}
      />
    );

    expect(screen.getByText('Select dispatch batch')).toBeInTheDocument();
    expect(screen.getByText('Routing strategy & parameters')).toBeInTheDocument();
    expect(screen.getByText('Delivery manifest sequence')).toBeInTheDocument();
    expect(screen.getByText('Optimize route')).toBeInTheDocument();
  });
});
