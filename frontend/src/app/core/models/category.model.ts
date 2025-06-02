// src/app/core/models/category.model.ts
export interface Category {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  // iconUrl?: string; // If you added this
  createdAt?: Date;
  updatedAt?: Date;
}