// src/app/core/models/manufacturer.model.ts
import { User } from './user.model';

export interface CompanyAddress {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface ManufacturerDocument {
  _id: string;
  fileName: string;
  filePath: string;
  documentType: string;
  uploadedAt: Date;
}

export interface Manufacturer {
  _id: string;
  userAccount: string | User; // Can be ID or populated User object
  companyName: string;
  companyAddress: CompanyAddress;
  companyEmail?: string;
  companyPhone?: string;
  website?: string;
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'resubmit_required';
  documents: ManufacturerDocument[];
  adminRemarks?: string;
  createdAt?: Date;
  updatedAt?: Date;
}