export interface CreatePermissionInput {
  name: string;
  type: "VENDOR" | "ADMIN";
  roleNames?: string[];
}

export interface UpdatePermissionInput {
  name?: string;
  roleNames?: string[];
}
