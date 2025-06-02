// src/app/core/models/product.model.ts
import { Category } from './category.model';
import { Manufacturer } from './manufacturer.model';

export interface ProductImage {
  url: string;
  caption?: string;
}

export interface ProductComposition {
  material: string;
  percentage?: number;
}

export interface ProductPrice {
  amount?: number;
  currency?: string;
}

// --- NEW DPP Interfaces ---
export interface EnvironmentalCertification {
  _id?: string; // Mongoose might add this, not strictly needed for form unless updating individual certs
  name: string; // Changed from optional to required for form usability
  issuer: string; // Changed from optional to required
  certId?: string;
  validUntil?: Date | string; // Use string for form, convert to Date if needed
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
// --- END NEW DPP Interfaces ---

export interface Product {
  _id: string;
  name: string;
  description: string;
  manufacturer: string | Manufacturer;
  category: string | Category;
  sku?: string;
  images: ProductImage[];
  qrCodeData?: string;
  origin?: string;
  composition: ProductComposition[];
  // certifications: string[]; // <<--- REMOVED as per your decision
  price?: ProductPrice;
  isActive: boolean;
  averageRating?: number;
  numberOfReviews?: number;
  createdAt?: Date | string; // Allow string for easier handling from JSON
  updatedAt?: Date | string; // Allow string

  // --- ADDED DPP Information ---
  dppInformation?: DPPInformation;
}

// Updated ProductFormData to include dppInformation
export interface ProductFormData {
  name: string;
  description: string;
  categoryId: string;
  sku?: string;
  images: ProductImage[];
  origin?: string;
  composition: ProductComposition[];
  // certifications: string[]; // <<--- REMOVED
  price?: ProductPrice; // Make sure this matches form structure
  isActive?: boolean;

  // --- ADDED DPP Information to FormData ---
  dppInformation?: DPPInformation;
}