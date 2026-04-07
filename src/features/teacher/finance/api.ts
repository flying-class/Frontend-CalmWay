import { axiosClient } from '@shared/api/axiosClient';

export interface RevenueSummary {
  totalRevenue: number;
  revenueByClass: {
    classId: string;
    title: string;
    revenue: number;
  }[];
}

export interface MonthlyRevenue {
  month: number;
  total: number;
}

export const fetchRevenueSummaryApi = async (): Promise<RevenueSummary> => {
  const res: any = await axiosClient.get('/revenue/summary');
  // Unwrap data depending on interceptor
  return res?.data || res;
};

export const fetchMonthlyRevenueApi = async (year: number = 2026): Promise<MonthlyRevenue[]> => {
  const res: any = await axiosClient.get(`/revenue/monthly?year=${year}`);
  return res?.data || res;
};
