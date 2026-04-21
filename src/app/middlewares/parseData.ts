// Middleware to parse JSON string from form-data to convert  to  object
export const parseData = (req: any, res: any, next: any) => {
  if (!req.body?.data) return next();

  try {
    req.body = JSON.parse(req.body.data);
    next();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format in 'data'",
    });
  }
};