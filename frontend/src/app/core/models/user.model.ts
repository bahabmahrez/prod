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
}