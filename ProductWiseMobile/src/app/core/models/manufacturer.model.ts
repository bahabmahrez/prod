





export interface ManufacturerInfo {
  _id: string;
  companyName: string;
  companyEmail?: string;
  website?: string;
  verificationStatus?: 'pending' | 'approved' | 'rejected' | 'resubmit_required';
  
  
}