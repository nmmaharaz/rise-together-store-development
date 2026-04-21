export interface INotification {
  userId: string;
  title: string;
  type: string;
  message: string;
  isRead?: boolean;
  metadata?: any;
}
