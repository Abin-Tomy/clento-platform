import 'server-only';
import { contracts } from '@/mocks/contracts';
import { customerProfiles } from '@/mocks/customerProfiles';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import { staff } from '@/mocks/staff';
import type { ContractPageData, ContractRow, ContractSummary } from '@/types/contract';
import type { CustomerKind } from '@/types/customer';
import { byEnd, contractStatus, contractSummary, contractTerms, isInForce } from './contractRules';
import { TODAY } from './today';

/*
 * Contracts (13). The rules (status from the dates, scope and monthly value from the sites) live
 * in contractRules.ts, so the page applies the same ones to contracts created in this session.
 */

const siteById = new Map(sites.map((s) => [s.id, s]));
const customerById = new Map(customers.map((c) => [c.id, c]));
const profiles = new Map(customerProfiles.map((p) => [p.customerId, p]));

const rows: ContractRow[] = contracts
  .map((c) => {
    const covered = c.siteIds.map((id) => {
      const site = siteById.get(id);
      if (!site || site.customerId !== c.customerId)
        throw new Error(`Contract ${c.id}: site ${id} is not a site of ${c.customerId}`);
      return site;
    });
    const customer = customerById.get(c.customerId);
    if (!customer) throw new Error(`Contract ${c.id}: unknown customer ${c.customerId}`);
    return {
      id: c.id,
      customerId: c.customerId,
      customerName: customer.name,
      siteIds: c.siteIds,
      ...contractTerms(covered),
      start: c.start,
      end: c.end,
      status: contractStatus(c, TODAY),
    };
  })
  .sort(byEnd);

/*
 * Customer kind (step 13): a customer is Contract while at least one of their contracts is in
 * force (Active or Renewing), otherwise Retail. Draft and Expired contracts do not count, so
 * every Contract customer has a row in the Active or Renewing soon tab of /contracts.
 */
const contractCustomers = new Set(rows.filter((r) => isInForce(r.status)).map((r) => r.customerId));

export function customerKind(customerId: string): CustomerKind {
  return contractCustomers.has(customerId) ? 'contract' : 'retail';
}

/** Every contract with its worked-out status, ending soonest first. */
export async function getContracts(): Promise<ContractRow[]> {
  return rows;
}

export async function getContractSummary(): Promise<ContractSummary> {
  return contractSummary(rows);
}

/** What a contract's page needs, for the stored contracts and those made in this session. */
export async function getContractPageData(): Promise<ContractPageData> {
  return {
    contracts: rows,
    renewed: contracts.filter((c) => c.renewed).map((c) => c.id),
    parties: customers.map((c) => ({
      id: c.id,
      name: c.name,
      kind: customerKind(c.id),
      area: c.area,
      contactName: profiles.get(c.id)?.contactName ?? null,
      email: c.email ?? null,
      phone: c.phone ?? null,
      address: c.address ?? null,
      gstin: profiles.get(c.id)?.gstin || null,
      joinedOn: c.joinedOn,
    })),
    sites,
    people: staff.flatMap((s) =>
      s.siteId === null
        ? []
        : [{ id: s.id, name: s.name, role: s.role, status: s.status, siteId: s.siteId }],
    ),
    today: TODAY,
  };
}
