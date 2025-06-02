// src/app/core/models/manufacturer.model.ts

// This can be a more detailed interface if your backend populates more fields
// for the 'manufacturer' field within a Product.
// Based on your backend's productController getProductById:
// .populate('manufacturer', 'companyName companyEmail website verificationStatus');
export interface ManufacturerInfo {
  _id: string;
  companyName: string;
  companyEmail?: string;
  website?: string;
  verificationStatus?: 'pending' | 'approved' | 'rejected' | 'resubmit_required';
  // Add any other fields that your backend's Manufacturer model might expose
  // and that you populate into the Product's manufacturer field.
}