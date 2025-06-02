// src/app/core/models/product.model.ts

import { Category } from './category.model'; // Assuming this exists and is correct
import { ManufacturerInfo } from './manufacturer.model'; // Assuming this exists

export interface ProductImage {
  _id?: string;
  url: string;
  caption?: string;
}

export interface ProductComposition {
  _id?: string;
  material: string;
  percentage: number; // Assuming percentage is always provided from backend if composition exists
}

export interface ProductPrice {
  amount?: number;
  currency?: string;
}

// --- NEW/UPDATED DPP Interfaces (to match backend and PIM) ---
export interface EnvironmentalCertification {
  _id?: string;
  name: string;
  issuer: string;
  certId?: string;
  validUntil?: Date | string; // string from backend, can be Date in UI
  linkToCert?: string;
}

export interface DPPInformation {
  carbonFootprint?: {
    value?: number;
    unit?: string;
    assessmentMethod?: string;
  };
  waterUsage?: {
    value?: number;
    unit?: string;
    assessmentMethod?: string;
  };
  recycledContentPercentage?: number;
  recyclabilityInformation?: string;
  renewableEnergyUsagePercentage?: number;
  environmentalCertifications?: EnvironmentalCertification[];
  dppComplianceDocumentLink?: string;
}
// --- END NEW/UPDATED DPP Interfaces ---

export interface Product {
  _id: string;
  name: string;
  description: string;
  manufacturer: ManufacturerInfo | string; // Keep as is, backend populates if object
  category: Category | string;         // Keep as is, backend populates if object
  sku?: string;
  images?: ProductImage[];
  qrCodeData?: string;
  origin?: string;
  composition?: ProductComposition[];
  // certifications?: string[]; // <<--- REMOVE THIS OLD FIELD
  price?: ProductPrice;
  isActive?: boolean; // Assuming backend provides this
  averageRating?: number;
  numberOfReviews?: number;
  createdAt?: string; // Or Date
  updatedAt?: string; // Or Date

  // --- ADDED DPP Information ---
  dppInformation?: DPPInformation;
}

// Re-exports are fine if used
export { Category } from './category.model';
export { ManufacturerInfo } from './manufacturer.model';