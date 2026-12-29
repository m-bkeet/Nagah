// ============================================================================
// Nagah Domain: Branch Entity Definitions
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import { BranchId } from './identity';

export interface BranchEntity {
  branchId: BranchId;
  branchCode: string;
  name: string;
  address: string;
  phone: string;
  manager: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'PLANNED';
  googleMapsUrl: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  description: string;
  logo?: string;
  coverImage?: string;
  portfolioId: string;
  stats: {
    labsCount: number;
    groupsCount: number;
    trainersCount: number;
    studentsCount: number;
    computersCount: number;
  };
  createdAt: string;
  updatedAt: string;
}
