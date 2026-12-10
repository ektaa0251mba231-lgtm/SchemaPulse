export interface SampleDatasetOption {
  id: string;
  label: string;
  fileName: string;
  description: string;
  buildCsv: () => string;
}

export const SAMPLE_DATASETS: SampleDatasetOption[] = [
  {
    id: 'saas-churn',
    label: 'SaaS Subscription Churn',
    fileName: 'saas_customer_churn.csv',
    description: '180 B2B customer accounts with usage telemetry, billing tier, support tickets, and churn outcome.',
    buildCsv: () => {
      const headers = [
        'account_id',
        'plan_tier',
        'billing_cycle',
        'tenure_months',
        'monthly_spend_usd',
        'weekly_active_users',
        'feature_adoption_pct',
        'support_tickets_90d',
        'avg_ticket_resolution_hrs',
        'nps_score',
        'contract_renewal_date',
        'churned',
      ];
      const tiers = ['Starter', 'Growth', 'Scale', 'Enterprise'];
      const cycles = ['Monthly', 'Annual'];
      const rows: string[] = [headers.join(',')];

      // Deterministic pseudo-random generator so sample dataset is reproducible
      let seed = 42;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      for (let i = 1; i <= 180; i++) {
        // Inject 3 exact duplicate rows to exercise duplicate profiling
        const idx = i === 150 ? 12 : i === 165 ? 45 : i === 178 ? 88 : i;
        const tierIdx = idx % 4;
        const tier = tiers[tierIdx];
        const cycle = (idx + tierIdx) % 3 === 0 ? cycles[0] : cycles[1];
        const tenure = Math.max(1, Math.round(2 + ((idx * 7) % 48) + tierIdx * 4));
        const baseSpend = [49, 199, 599, 1850][tierIdx];
        // Inject 4 outlier spend rows
        const spend =
          idx === 23 || idx === 97
            ? baseSpend * 6.5
            : Math.round(baseSpend * (0.85 + ((idx * 13) % 35) / 100));
        const wau = Math.max(
          1,
          Math.round((tierIdx + 1) * 6 + (tenure % 15) + (idx % 9) * 2)
        );
        const adoption = Math.min(
          100,
          Math.max(8, Math.round(28 + tierIdx * 12 + wau * 0.8 - (idx % 7) * 3))
        );
        const tickets = idx === 41 || idx === 112 ? 29 : Math.round((idx * 5) % 9);
        const resolutionHrs =
          idx % 14 === 0
            ? ''
            : (4.5 + tickets * 2.1 + (idx % 6) * 1.4).toFixed(1);
        const nps =
          idx % 11 === 0
            ? ''
            : String(Math.max(-100, Math.min(100, Math.round(65 - tickets * 8 + adoption * 0.3))));
        const month = String((idx % 12) + 1).padStart(2, '0');
        const day = String(((idx * 3) % 28) + 1).padStart(2, '0');
        const renewalDate = `2026-${month}-${day}`;
        const churnRisk =
          (cycle === 'Monthly' ? 0.25 : 0) +
          (tickets > 5 ? 0.35 : 0) +
          (adoption < 45 ? 0.3 : 0) +
          (tenure < 6 ? 0.2 : 0);
        const churned = churnRisk + (rand() * 0.3 - 0.15) > 0.55 ? 'Yes' : 'No';

        rows.push(
          [
            `ACC-${String(idx).padStart(4, '0')}`,
            tier,
            cycle,
            tenure,
            spend,
            wau,
            adoption,
            tickets,
            resolutionHrs,
            nps,
            renewalDate,
            churned,
          ].join(',')
        );
      }
      return rows.join('\n');
    },
  },
  {
    id: 'supply-chain',
    label: 'Supply Chain Delivery Latency',
    fileName: 'logistics_shipments.csv',
    description: '150 freight shipments with carrier, route distance, warehouse dwell hours, cost, and late delivery status.',
    buildCsv: () => {
      const headers = [
        'shipment_id',
        'origin_hub',
        'carrier_name',
        'freight_mode',
        'distance_km',
        'cargo_weight_kg',
        'warehouse_dwell_hrs',
        'shipping_cost_usd',
        'fuel_surcharge_pct',
        'customs_hold',
        'transit_days',
        'delayed_delivery',
      ];
      const hubs = ['Chicago', 'Rotterdam', 'Singapore', 'Dallas', 'Frankfurt'];
      const carriers = ['NorthStar Freight', 'Apex Logistics', 'BlueLine Cargo', 'Horizon Express'];
      const modes = ['Road', 'Rail', 'Air', 'Ocean'];
      const rows: string[] = [headers.join(',')];

      for (let i = 1; i <= 150; i++) {
        const idx = i === 140 ? 18 : i === 149 ? 62 : i;
        const hub = hubs[idx % hubs.length];
        const carrier = carriers[(idx * 3) % carriers.length];
        const mode = modes[(idx + 1) % modes.length];
        const distance = Math.round(180 + ((idx * 173) % 4800));
        const weight =
          idx === 33 || idx === 104
            ? 28500
            : Math.round(120 + ((idx * 97) % 6400));
        const dwell =
          idx % 15 === 0 ? '' : (2.0 + ((idx * 11) % 36) * 0.8).toFixed(1);
        const cost = Math.round(
          95 + distance * (mode === 'Air' ? 0.95 : 0.32) + weight * 0.08
        );
        const surcharge = (6.5 + ((idx * 7) % 12) * 0.75).toFixed(2);
        const customs = mode === 'Ocean' || mode === 'Air' ? (idx % 5 === 0 ? 'Yes' : 'No') : 'No';
        const dwellNum = dwell === '' ? 10 : Number(dwell);
        const transit = Math.max(
          1,
          Math.round(
            distance / (mode === 'Air' ? 1400 : mode === 'Ocean' ? 420 : 650) +
              dwellNum / 18 +
              (customs === 'Yes' ? 2.5 : 0)
          )
        );
        const delayed = transit > 6 || dwellNum > 22 ? '1' : '0';

        rows.push(
          [
            `SHP-${10000 + idx}`,
            hub,
            carrier,
            mode,
            distance,
            weight,
            dwell,
            cost,
            surcharge,
            customs,
            transit,
            delayed,
          ].join(',')
        );
      }
      return rows.join('\n');
    },
  },
];
