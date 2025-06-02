export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: 'consumer' | 'manufacturer' | 'admin';
  token?: string; // Optional: might not always be part of the user object itself
  // manufacturerDetails?: any; // If you need to store this for manufacturer users
  // Add other fields from your backend's user model as needed
}