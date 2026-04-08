// ===================
// Types

/// <reference path="../generated/ManifestTypes.d.ts" />

import { IInputs, IOutputs } from "../generated/ManifestTypes";

// ===================
export interface TimeSlot {
  id?: string;
  TempId: string;
  ava_specificscheduleReferentialId: string| null;
  ava_starttime: string;
  ava_endtime: string;
  DaySliceId: string | null;
  DaySliceRank: number | null;
  weekID: string | null;
  isWorking: boolean;          // Whether the day is a working day

  isKeyHolder: boolean;
  storeId: string;

  day: string;
  ava_weekdayscodes: { Value: number }[];


  IsUpdated?: boolean;
  IsDeleted?: boolean;
  IsCreated?: boolean;
  

}
// Enhanced error detail interface
export interface DetailedErrorInfo {
  contextId: string;
  contextName: string;
  day: string;
  errorType:string;
  errorMessage: string;
  slotId?: string;
  currentValue?: any;
  expectedValue?: any;
}

export interface EnhancedErrorSummary extends ErrorSummary {
  detailedErrors: DetailedErrorInfo[];
}

export interface TempTimeSlot {
  ava_specificscheduleReferentialId: string| null;
  ava_starttime: string;
  ava_endtime: string;
  DaySliceId: string | null;
  DaySliceRank: number | null;
  isWorking: boolean;          // Whether the day is a working day
  storeId: string;
  isKeyHolder: boolean;
  IsUpdated?: boolean;
  IsDeleted?: boolean;
  IsCreated?: boolean;
  TempId: string;
}

export interface SpecificScheduleReferential {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  KeyHolderResponsability: boolean;
}

export interface DaySlice {
  id: string;
  name: string;
  rank: number;
  tempId:string;
}

export interface LunchTime {
  Name: string;
  Start: string;
  End: string;
  daySlicesid: string;
  rank: number;
}

export interface Week {
  id: string;
  name: string;
  HexColor?: string;
  order : number;
}

export interface Store {
  id: string;
  name: string;
}

//export type Granularity = "Magasin" | "Département" | "Métier";
export interface ErrorSummary {
  totalErrors: number;
  missingSchedules: number;
  invalidPercentages: number;
  lunchTimeViolations: number;
  percentageSumIssues: number;
  errorDetails: string[];
}

export interface TimeSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  day: string;
  week: Week | null;

  timeSlot: TimeSlot | null;
  store: Store;
  onSave: (slot: TimeSlot) => void;
  //granularity: Granularity;
  specificSchedules: SpecificScheduleReferential[];
  daySlices: DaySlice[];
  isKeyHolder: boolean;

  // Add these missing props for validation
  lunchTimes?: LunchTime[];
  currentSpecificSchedules?: SpecificScheduleReferential[];
}

export interface TimeSlotsProps {
  context: ComponentFramework.Context<IInputs>;
  notifyOutputChanged: (newOutputs: Partial<IOutputs>) => void;
  onTimeSlotsChange: (timeSlots: TimeSlot[]) => void; // New callback for time slots changes
  specificSchedules: SpecificScheduleReferential[];
  //skills: Skill[];
  weeks: Week[];
  store: Store;
  daySlices: DaySlice[];
  lunchTimes: LunchTime[];
  rawTimeSlots: TimeSlot[];
  //granularityInput: Granularity;
  closingDays: ClosingDaysProps[];
  resetTrigger: string | null;
  isKeyHolder: boolean;
  isEdit: boolean;
  dayMappings: DayMapping[]; // Add this new field
  labels: Labels; // Added labels property

}

export interface ClosingDaysProps {
  Value: number;
}

export interface DayMapping {
  ava_name: string; // Localized name (e.g., "Lundi")
  ava_sourcevalue: string; // English name (e.g., "Monday")
}
export interface Labels {
  [key: string]: string;
}