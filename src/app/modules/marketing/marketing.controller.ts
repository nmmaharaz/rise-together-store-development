import { Request, Response } from 'express';

import { MarketingService } from './marketing.service';
import sendResponse from '../../../utils/sendResponse';
import catchAsync from '../../../utils/catchAsync';

const getStoreMarketingConfig = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as { storeId: string };

  const result = await MarketingService.getConfigByStoreId(storeId);

  if (!result) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: 'No marketing configuration found for this store.',
      data: null,
    });
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Marketing configuration retrieved successfully!',
    data: result,
  });
});

const updateConfig = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as { storeId: string };

  const result = await MarketingService.updateConfigIntoDB(storeId, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Marketing setup updated successfully!',
    data: result,
  });
});

const getStoreFeed = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId:string};
  const xmlData = await MarketingService.generateXmlFeedData(storeId);

  res.header('Content-Type', 'application/xml');
  
  res.header('Cache-Control', 'public, max-age=3600, s-maxage=3600'); 
  res.status(200).send(xmlData);
});



const getStoreSitemap = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId: string};
  const xmlData = await MarketingService.generateSitemapXml(storeId);

  res.header('Content-Type', 'application/xml');
  res.header('Cache-Control', 'public, max-age=7200, s-maxage=7200'); 
  res.status(200).send(xmlData);
});
export const MarketingController = {
  getStoreMarketingConfig,
  updateConfig,
  getStoreFeed,
  getStoreSitemap,
};