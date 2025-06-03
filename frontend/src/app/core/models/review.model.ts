// src/app/core/models/review.model.ts
import { Product } from './product.model'; // Assuming Product is defined in product.model.ts

export interface ReviewerInfo {
  _id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
}

export interface Review {
  _id: string;
  // Make product flexible here: it can be just an ID or a populated Product object
  product: Product | string;
  user: ReviewerInfo | string;
  rating: number;
  comment?: string;
  createdAt?: string;
  updatedAt?: string;
}