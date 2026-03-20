export interface User {
  _id?: string;
  email: string;
  displayName: string;
  password: string; // Hashed password
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithoutPassword {
  _id: string;
  email: string;
  displayName: string;
  createdAt: Date;
  updatedAt: Date;
}

