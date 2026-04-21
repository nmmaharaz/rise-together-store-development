import { NextFunction, Request, Response } from "express";

const catchAsync =
  <T extends Request = Request>(
    fn: (req: T, res: Response, next: NextFunction) => Promise<any>
  ) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as T, res, next)).catch((error: any) => {
      if (process.env.NODE_ENV === "development") {
        console.log(error);
      }
      next(error);
    });
  };

export default catchAsync;