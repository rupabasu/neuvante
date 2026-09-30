export const STANDARD_PERFUME_SIZES = [10, 15, 30, 50, 100, 120, 200, 250];

export interface PerfumeSizeRow {
  id?: string;
  bottleSizeMl: number | string;
  unitPrice: number | string;
  quantity: number | string;
}

export interface ProductBlock {
  id: string;
  productId: string;
  productName: string;
  items: PerfumeSizeRow[];
}
