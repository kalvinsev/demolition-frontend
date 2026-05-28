export type ContainerStatus =
  | "available"
  | "in_use"
  | "pickup_requested"
  | "overdue"
  | "maintenance"
  | "retired";

export type ContainerSize =
  | "10yd"
  | "15yd"
  | "20yd"
  | "30yd"
  | "40yd";

export interface DriverSummary {
  id: string;
  first_name: string;
  last_name: string;
}

export interface Container {
  id: string;
  container_number: string;
  size: ContainerSize;
  status: ContainerStatus;
  latitude: number | null;
  longitude: number | null;
  current_address: string | null;
  notes: string | null;
  year_manufactured: string | null;
  condition: string | null;
  last_driver_id: string | null;
  last_driver: DriverSummary | null;
  created_at: string;
  updated_at: string | null;
}

export interface ContainerMapPin {
  id: string;
  container_number: string;
  size: ContainerSize;
  status: ContainerStatus;
  latitude: number | null;
  longitude: number | null;
  current_address: string | null;
  last_driver: DriverSummary | null;
}

export interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  role: "admin" | "dispatcher" | "driver";
  is_active: boolean;
}

export interface TimeEntry {
  id: string;
  employee_id: string;
  clock_in: string;
  clock_out: string | null;
  clock_in_latitude: number | null;
  clock_in_longitude: number | null;
  clock_out_latitude: number | null;
  clock_out_longitude: number | null;
  break_start: string | null;
  break_start_latitude: number | null;
  break_start_longitude: number | null;
  break_end: string | null;
  break_end_latitude: number | null;
  break_end_longitude: number | null;
  notes: string | null;
  total_hours: number | null;
  break_minutes: number | null;
  created_at: string;
}

export interface EmployeeWithStatus {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: "admin" | "dispatcher" | "driver";
  clock_status: "clocked_in" | "on_break" | "clocked_out";
  clock_in: string | null;
}

export interface DayBreakdown {
  date: string;
  hours: number;
}

export interface EmployeePayrollSummary {
  employee_id: string;
  employee_name: string;
  role: string;
  regular_hours: number;
  overtime_hours: number;
  total_hours: number;
  pay_rate: number;
  regular_pay: number;
  overtime_pay: number;
  gross_pay: number;
  days: DayBreakdown[];
}

export interface PayrollReport {
  period_start: string;
  period_end: string;
  pay_rate: number;
  employees: EmployeePayrollSummary[];
  total_hours: number;
  total_payroll: number;
}
