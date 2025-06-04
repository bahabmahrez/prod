
import { Product } from './product.model'; 

export interface ReviewerInfo {
  _id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
}

export interface Review {
  _id: string;
  
  product: Product | string;
  user: ReviewerInfo | string;
  rating: number;
  comment?: string;
  createdAt?: string;
  updatedAt?: string;
}