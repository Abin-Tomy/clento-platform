// Mock data. Read it only through src/lib/data, never from a page or component.
import type { FinanceAssumptions } from '@/types/finance';

/**
 * Cost assumptions for Finance (17) until payroll and accounts data exist. Revenue, cost of
 * goods and invoices are not here: the data layer derives them from the orders and bookings.
 *
 * Calibrated in step 12. With other costs at ₹1,30,000 the margin came out at 43.9%, outside
 * the 15 to 35% band; other costs were raised to ₹5,00,000 (rent, utilities, insurance,
 * software and partner crews for overflow jobs), giving 28.1%.
 */
export const financeAssumptions: FinanceAssumptions = {
  /** Monthly cost to company per person, by role (wage, PF, ESI, overtime). */
  monthlyWageByRole: {
    'Housekeeping lead': 32000,
    'Deep-cleaning specialist': 28000,
    'Washroom technician': 26000,
    Housekeeper: 24000,
    'Store packer': 22000,
    Driver: 26000,
  },
  /** Delivery vans and fuel, per month. */
  vehiclesAndFuel: 110000,
  /** Everything else, per month. */
  other: 500000,
  /** Invoices fall due this many days after they are sent (unpaid after that: overdue). */
  invoiceTermsDays: 14,
};

/** Change against the previous 30 days, for the KPI cards. TODO(data): derive once history exists. */
export const financeDeltas = { revenue: 0.114, expenses: 0.062, netProfit: 0.24 };
