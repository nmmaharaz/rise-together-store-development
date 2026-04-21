// src/types/request.ts
import { Request } from "express";

export interface TypedRequest<TParams extends Record<string, any> = {}, TBody = {}>
  extends Request {
  params: TParams;
  body: TBody;
}