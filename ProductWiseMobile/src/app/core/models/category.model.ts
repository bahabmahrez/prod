// src/app/core/models/category.model.ts

// Based on your backend's productController getProductById:
// .populate('category', 'name description')
export interface Category {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean; // From your Category.model.js
  // Add other fields as necessary
}