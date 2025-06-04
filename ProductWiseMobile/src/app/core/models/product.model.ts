

import { Category } from './category.model'; 
import { ManufacturerInfo } from './manufacturer.model'; 

export interface ProductImage {
  _id?: string;
  url: string;
  caption?: string;
}

export interface ProductComposition {
  _id?: string;
  material: string;
  percentage: number; 
}

export interface ProductPrice {
  amount?: number;
  currency?: string;
}


export interface EnvironmentalCertification {
  _id?: string;
  name: string;
  issuer: string;
  certId?: string;
  validUntil?: Date | string; 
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


export interface Product {
  _id: string;
  name: string;
  description: string;
  manufacturer: ManufacturerInfo | string; 
  category: Category | string;         
  sku?: string;
  images?: ProductImage[];
  qrCodeData?: string;
  origin?: string;
  composition?: ProductComposition[];
  
  price?: ProductPrice;
  isActive?: boolean; 
  averageRating?: number;
  numberOfReviews?: number;
  createdAt?: string; 
  updatedAt?: string; 

  
  dppInformation?: DPPInformation;
}


export { Category } from './category.model';
export { ManufacturerInfo } from './manufacturer.model';