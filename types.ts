
export interface YearTenure {
  h1: number; // Jan - Jun
  h2: number; // Jul - Dec
}

export interface SalaryComponents {
  basic100: number;
  daRates: number[]; // 6 values: [Y1-Jan, Y1-Jul, Y2-Jan, Y2-Jul, Y3-Jan, Y3-Jul]
  yearTenures: YearTenure[]; // 3 values for Y1, Y2, Y3
  hra100: number;
  gis: number;
  profTax: number;
  npsPercent: number;
}

export interface ArrearCalculation {
  year: number;
  paidPercentage: number;
  arrearPercentage: number;
  
  fullGross: number; 
  fullNet: number;   
  
  paidGross: number;
  paidNet: number;
  
  grossArrear: number;
  netArrear: number;
  
  monthlyNetArrearAvg: number;
  daStart: number;
  daEnd: number;
  totalMonths: number;
}

export interface ExtractionResult {
  basic: number;
  da: number;
  hra: number;
  employeeName?: string;
  designation?: string;
  joiningDate?: string;
}
