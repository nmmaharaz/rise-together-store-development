export interface JwtPayload {
  userId: string;
  name?: string | undefined;
  email: string;
  role: string;
  permissions: string[];
  rolePermissions: string[];
  rp: string;
}

export interface AccessTokenPayload {
  userId: string;
  role: string;
  type: string;
}
