import { useCallback } from "react";
import {
  DayMapping,
  DaySlice,
  Week,
  Labels,
  LunchTime,
  SpecificScheduleReferential,
  TimeSlot,
} from "./models";


  export const selectStyles = {
    menuPortal: (base: any) => ({ 
      ...base, 
      zIndex: 9999,
      fontFamily: 'var(--ts-font-sans)'
    }),
    menu: (base: any) => ({
      ...base,
      zIndex: 9999,
      fontFamily: 'var(--ts-font-sans)'
    }),
    control: (base: any, state: any) => ({
      ...base,
      fontFamily: 'var(--ts-font-sans)',
      fontSize: '0.9rem',
      minHeight: '38px',
      borderColor: state.isFocused ? '#ff710c' : '#dee2e6',
      boxShadow: state.isFocused ? '0 0 0 1px #ff710c' : 'none',
      '&:hover': {
        borderColor: state.isFocused ? '#ff710c' : '#adb5bd'
      }
    }),
    option: (base: any, state: any) => ({
      ...base,
      backgroundColor: state.isSelected 
        ? '#ff710c' 
        : state.isFocused 
          ? '#fff4ec' 
          : 'white',
      color: state.isSelected ? 'white' : '#212529',
      '&:hover': {
        backgroundColor: state.isSelected ? '#ff710c' : '#ffe5d6'
      }
    }),
    indicatorSeparator: (base: any) => ({
      ...base,
      backgroundColor: '#dee2e6'
    }),
    dropdownIndicator: (base: any, state: any) => ({
      ...base,
      color: '#6c757d',
      '&:hover': {
        color: '#495057'
      }
    }),
    clearIndicator: (base: any, state: any) => ({
      ...base,
      color: '#6c757d',
      '&:hover': {
        color: '#495057'
      }
    }),
    multiValue: (base: any) => ({
      ...base,
      backgroundColor: '#ff710c'
    }),
    multiValueLabel: (base: any) => ({
      ...base,
      color: 'white'
    }),
    
    multiValueRemove: (base: any) => ({
      ...base,
      color: 'white',
      ':hover': {
        backgroundColor: '#e5650a',
        color: 'white'
      }
    })
  };
export const parseJSONInput = (input: any): any => {
  try {
    if (input && typeof input === "string") return JSON.parse(input);
    return input || [];
  } catch {
    return [];
  }
};
// export const isPercentageSumValid = (slots: TimeSlot[]) => {
//   const sum = slots.reduce((acc, s) => acc + (s.ava_assignmentratio || 0), 0);
//   return sum === 100;
// };

export const WEEKDAY_CODES: Record<number, string> = {
  553560000: "Monday",
  553560001: "Tuesday",
  553560002: "Wednesday",
  553560003: "Thursday",
  553560004: "Friday",
  553560005: "Saturday",
  553560006: "Sunday",
};
export const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
export const FULL_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const DEFAULT_DAY_MAPPINGS: DayMapping[] = [
  { ava_name: "Monday", ava_sourcevalue: "Monday" },
  { ava_name: "Tuesday", ava_sourcevalue: "Tuesday" },
  { ava_name: "Wednesday", ava_sourcevalue: "Wednesday" },
  { ava_name: "Thursday", ava_sourcevalue: "Thursday" },
  { ava_name: "Friday", ava_sourcevalue: "Friday" },
  { ava_name: "Saturday", ava_sourcevalue: "Saturday" },
  { ava_name: "Sunday", ava_sourcevalue: "Sunday" },
];
let currentDayMappings: DayMapping[] = DEFAULT_DAY_MAPPINGS;
export const setDayMappings = (dayMappings: DayMapping[]): void => {
  if (dayMappings && dayMappings.length === 7) {
    currentDayMappings = dayMappings;
  } else {
    console.warn(
      "Invalid day mappings provided, using default English mappings"
    );
    currentDayMappings = DEFAULT_DAY_MAPPINGS;
  }
};

export const getDayMappings = (): DayMapping[] => {
  return currentDayMappings;
};

export const getLocalizedDayName = (englishDayName: string): string => {
  const mapping = currentDayMappings.find(
    (m) => m.ava_sourcevalue === englishDayName
  );
  return mapping ? mapping.ava_name : englishDayName;
};

export const getEnglishDayName = (localizedDayName: string): string => {
  const mapping = currentDayMappings.find(
    (m) => m.ava_name === localizedDayName
  );
  return mapping ? mapping.ava_sourcevalue : localizedDayName;
};

export const getDaysAbbreviated = (): string[] => {
  const orderedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  return orderedDays.map((englishDay) => {
    const localizedName = getLocalizedDayName(englishDay);
    return localizedName.charAt(0).toUpperCase();
  });
};

// Dynamic FULL_DAYS array - returns localized full day names
export const getFullDays = (): string[] => {
  const orderedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  return orderedDays.map((englishDay) => getLocalizedDayName(englishDay));
};

export const getDayNameFromCode = (code: number): string => {
  return WEEKDAY_CODES[code] || "Monday";
};

export const getLocalizedDayNameFromCode = (code: number): string => {
  const englishDay = getDayNameFromCode(code);
  return getLocalizedDayName(englishDay);
};

export const isLunchTimeValid = (
  slotSpecificSchedules: string | null,
  slotDaySliceId: string | null,
  slotDaySliceRank: number | null,
  daySlices: DaySlice[],
  lunchTimes: LunchTime[],
  specificSchedules: SpecificScheduleReferential[]
) => {
 
  if (!slotDaySliceId || !slotSpecificSchedules || !daySlices.some(ds => ds.id === slotDaySliceId)) return false; // no day slice → skip

  const slice = daySlices.find(
    (ds) =>
      ds.id === slotDaySliceId &&
      slotDaySliceRank != null &&
      ds.rank === slotDaySliceRank
  );
  if (!slice) return true;

  const daysliceLunchTimes = lunchTimes.filter(
    (lt) => lt.daySlicesid === slice.id && lt.rank === slice.rank
  );
  if (!daysliceLunchTimes.length) return true;

  const schedule = specificSchedules.find(
    (s) => s.id === slotSpecificSchedules
  );
  if (!schedule) return true;

  var isvalid = false;
  // Convert time strings to comparable numbers (ms since start of day)
  try {
    const parseTime = (timeStr: string) => {
      const [time, meridian] = timeStr.split(" ");
      let [hours, minutes] = time.split(":").map(Number);
      if (meridian.toLowerCase() === "pm" && hours !== 12) hours += 12;
      if (meridian.toLowerCase() === "am" && hours === 12) hours = 0;
      return hours * 60 + minutes; // minutes since midnight
    };

    const slotStart = parseTime(schedule.startTime);
    const slotEnd = parseTime(schedule.endTime);

    // Invalid if the slot starts before ALL lunch starts
    // and ends after ALL lunch ends

    isvalid = daysliceLunchTimes.every(
      (lt) => slotStart <= parseTime(lt.Start) && slotEnd >= parseTime(lt.End)
    );
  } catch {
    return false;
  }

  return isvalid;
};



// Additional validation function that can be used in other parts of the application
export const validateTimeSlotWithBreakLogic = (
  slot: TimeSlot,
  shouldShowDaySlice: boolean,
  daySlices: DaySlice[],
  lunchTimes: LunchTime[],
  specificSchedules: SpecificScheduleReferential[]
): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Validate schedule selection
  if (!slot.ava_specificscheduleReferentialId) {
    errors.push("Schedule is required");
  }

  // // Validate assignment ratio
  // if (slot.ava_assignmentratio <= 0 || slot.ava_assignmentratio > 100) {
  //   errors.push("Assignment ratio must be between 1 and 100");
  // }

  // Validate day slice based on break requirements
  if (!slot.DaySliceId) {
    errors.push("Day slice is required for skills that need breaks");
  }

  // Validate lunch time conflicts
  const lunchTimeValid = isLunchTimeValid(
    slot.ava_specificscheduleReferentialId,
    slot.DaySliceId,
    slot.DaySliceRank,
    daySlices,
    lunchTimes,
    specificSchedules
  );

  if (!lunchTimeValid && shouldShowDaySlice) {
    errors.push("Schedule conflicts with lunch time requirements");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// export function CompareSkillArrays(arr1: Skill[], arr2: Skill[]): boolean {
//   // Quick length check
//   if (arr1.length !== arr2.length) return false;

//   // Compare each item
//   for (let i = 0; i < arr1.length; i++) {
//     const item1 = arr1[i];
//     const item2 = arr2[i];

//     // Compare all relevant properties
//     if (
//       item1.id !== item2.id ||
//       item1.name !== item2.name ||
//       item1.departmentId !== item2.departmentId
//     ) {
//       return false;
//     }
//   }

//   return true;
// }

export function CompareDaySlices(arr1: DaySlice[], arr2: DaySlice[]): boolean {
  if (arr1.length !== arr2.length) return false;

  return arr1.every(
    (item, index) =>
      item.id === arr2[index].id && item.name === arr2[index].name
  );
}

export function CompareDepartments(
  arr1: Week[],
  arr2: Week[]
): boolean {
  if (arr1.length !== arr2.length) return false;

  return arr1.every((dept1, index) => {
    const dept2 = arr2[index];
    return dept1.id === dept2.id;
  });
}

export const getLabel = (
  labels: Labels,
  key: string,
  fallback: string = key
): string => {
  return labels[key] || fallback;
};

// Common label keys (you can expand this as needed)
export enum LabelKeys {
  // Granularity options
  GRANULARITY_STORE = "granularity_store",
  GRANULARITY_Week = "granularity_Week",
  GRANULARITY_SKILL = "granularity_skill",

  // General UI
  GRANULARITY_LABEL = "granularity_label",
  TIME_SLOTS_TITLE = "time_slots_title",
  ADD_BULK_TIME_SLOTS = "add_bulk_time_slots",
  BULK_CREATE_TIME_SLOTS = "bulk_create_time_slots",
  DAYS = "days",

  // New labels for subtitle
  CREATE_TIME_SLOTS_FOR_STORE = "create_time_slots_for_store",
  CREATE_TIME_SLOTS_FOR_Week = "create_time_slots_for_Week",
  CREATE_TIME_SLOTS_FOR_SKILL = "create_time_slots_for_skill",

  // Modal buttons
  SAVE = "save",
  CANCEL = "cancel",
  CLOSE = "close",
  ADD_TIME_SLOT = "add_time_slot",

  // Form labels
  SELECT_SCHEDULE = "select_schedule",
  SELECT_Week = "select_Week",
  SELECT_SKILL = "select_skill",
  SELECT_DAYS = "select_days",

  SELECT_DAY_SLICE = "select_day_slice",
  NO_DAY_SLICE = "no_day_slice",
  KEY_HOLDER = "key_holder",
  ASSIGNMENT_RATIO = "assignment_ratio",

  // Validation messages
  SCHEDULE_REQUIRED = "schedule_required",
  ASSIGNMENT_RATIO_INVALID = "assignment_ratio_invalid",
  LUNCH_TIME_CONFLICT = "lunch_time_conflict",
  PERCENTAGE_SUM_ERROR = "percentage_sum_error",
  PERCENTAGE_ABOVE_ZERO = "percentage_above_zero",
  DAYS_REQUIRED = "days_required",
  Week_REQUIRED = "Week_required",
  SKILL_REQUIRED = "skill_required",
  NO_BREAK_MANAGEMENT = "no_break_management",

  //Error Labels
  EMPTY_SLOTS = "emptySlots",
  INVALID_PERCENTAGE_SUM = "invalidPercentageSum",
  MISSING_SCHEDULE = "missingSchedule",
  INVALID_PERCENTAGE = "invalidPercentage",
  LUNCH_TIME_VIOLATION = "lunchTimeViolation",

  NO_TIME_SLOTS_DEFINED = "no_time_slots_defined",
  INVALID_PERCENTAGE_SUM_MSG = "invalid_percentage_sum_msg",
  MISSING_SCHEDULE_MSG = "missing_schedule_msg",
  NEGATIVE_PERCENTAGE_MSG = "negative_percentage_msg",
  PERCENTAGE_OVER_100_MSG = "percentage_over_100_msg",
  LUNCH_TIME_FAILED_MSG = "lunch_time_failed_msg",
}
// Default labels fallback
export const DEFAULT_LABELS: Labels = {
  [LabelKeys.GRANULARITY_STORE]: "Store",
  [LabelKeys.GRANULARITY_Week]: "Week",
  [LabelKeys.GRANULARITY_SKILL]: "Skill",
  [LabelKeys.GRANULARITY_LABEL]: "Granularity:",
  [LabelKeys.TIME_SLOTS_TITLE]: "Time slots",
  [LabelKeys.ADD_BULK_TIME_SLOTS]: "Add Bulk Time Slots",
  [LabelKeys.BULK_CREATE_TIME_SLOTS]: "Bulk Create Time Slots",

  [LabelKeys.CREATE_TIME_SLOTS_FOR_STORE]:
    "Create multiple time slots for Store Level",
  [LabelKeys.CREATE_TIME_SLOTS_FOR_Week]:
    "Create multiple time slots for Week Level",
  [LabelKeys.CREATE_TIME_SLOTS_FOR_SKILL]:
    "Create multiple time slots for Skill Level",
  [LabelKeys.DAYS]: "Days",

  [LabelKeys.SAVE]: "Save",
  [LabelKeys.CANCEL]: "Cancel",
  [LabelKeys.CLOSE]: "Close",
  [LabelKeys.ADD_TIME_SLOT]: "Add Time Slot",
  [LabelKeys.SELECT_SCHEDULE]: "Select Schedule",
  [LabelKeys.SELECT_Week]: "Select Week",
  [LabelKeys.SELECT_SKILL]: "Select Skill",
  [LabelKeys.SELECT_DAYS]: "Select operational days...",
  [LabelKeys.SELECT_DAY_SLICE]: "Select Day Slice",
  [LabelKeys.NO_DAY_SLICE]: "No day slice",
  [LabelKeys.KEY_HOLDER]: "Key Holder",
  [LabelKeys.ASSIGNMENT_RATIO]: "Assignment Ratio",
  [LabelKeys.SCHEDULE_REQUIRED]: "Schedule is required",
  [LabelKeys.ASSIGNMENT_RATIO_INVALID]:
    "Assignment ratio must be between 0-100",
  [LabelKeys.LUNCH_TIME_CONFLICT]: "Lunch time conflict detected",
  [LabelKeys.PERCENTAGE_SUM_ERROR]: "Total assignment ratio must equal 100%",
  [LabelKeys.PERCENTAGE_ABOVE_ZERO]: "All Assignment must be above 0%",
  [LabelKeys.DAYS_REQUIRED]: "Please select at least one day",
  [LabelKeys.Week_REQUIRED]: "Please select a Week",
  [LabelKeys.SKILL_REQUIRED]: "Please select a skill",
  [LabelKeys.NO_BREAK_MANAGEMENT]: " No break management",

  [LabelKeys.EMPTY_SLOTS]: "emptySlots",
  [LabelKeys.INVALID_PERCENTAGE_SUM]: "invalidPercentageSum",
  [LabelKeys.MISSING_SCHEDULE]: "missingSchedule",
  [LabelKeys.INVALID_PERCENTAGE]: "invalidPercentage",
  [LabelKeys.LUNCH_TIME_VIOLATION]: "lunchTimeViolation",

  [LabelKeys.NO_TIME_SLOTS_DEFINED]:
    "No time slots defined for operational day",
  [LabelKeys.INVALID_PERCENTAGE_SUM_MSG]: "Invalid percentage sum",
  [LabelKeys.MISSING_SCHEDULE_MSG]: "Missing specific schedule ID",
  [LabelKeys.NEGATIVE_PERCENTAGE_MSG]: "Negative percentage",
  [LabelKeys.PERCENTAGE_OVER_100_MSG]: "Percentage over 100%",
  [LabelKeys.LUNCH_TIME_FAILED_MSG]: "Lunch time validation failed",
};
