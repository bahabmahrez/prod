// src/app/core/models/user.model.ts
export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: 'consumer' | 'manufacturer' | 'admin';
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  // Add other user fields from your backend User model if needed for frontend logic
}