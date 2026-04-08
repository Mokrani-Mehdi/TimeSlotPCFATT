import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { Clock, ChevronDown, ChevronUp } from "lucide-react";
import {
  ClosingDaysProps,
  DaySlice,
  Week,
  DetailedErrorInfo,
  EnhancedErrorSummary,
  SpecificScheduleReferential,
  Store,
  TimeSlot,
  TimeSlotsProps,
} from "../../models";
import DayCell from "../DayCell/DayCell";
import {
  getDaysAbbreviated,
  getFullDays,
  getLocalizedDayName,
  isLunchTimeValid,
  WEEKDAY_CODES,
  DEFAULT_LABELS,
  LabelKeys,
  getLabel,
} from "../../Helper";
import BulkCreateModal from "../BulkCreateModal/BulkCreateModal";
import TimeSlotModal from "../TimeSlotsModal/TimeSlotModal";
// @ts-ignore
import "./timeSlots.css";


const TimeSlots: React.FC<TimeSlotsProps> = ({
  notifyOutputChanged,
  onTimeSlotsChange,
  specificSchedules: specificSchedulesProp,
  weeks: weeksProp,
  store: storeProp,
  daySlices: daySlicesProp,
  lunchTimes: lunchTimesProp,
  rawTimeSlots: rawTimeSlotsProp,
  resetTrigger,
  closingDays: closingDaysProp,
  isKeyHolder,
  isEdit,
  labels: labelsProp,
})  => {

  const [isDirty, setIsDirty] = useState(false);
  const [containsErrors, setContainsErrors] = useState(false);
  const [lastResetTrigger, setLastResetTrigger] = useState<string | null>(
    resetTrigger || null
  );
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(
    new Set()
  );
  const [bulkModalState, setBulkModalState] = useState({
    isOpen: false,
  });
const [modalState, setModalState] = useState<{
  isOpen: boolean;
  day: string;
  week: Week | null;
  timeSlot: TimeSlot[];
  onSave: (slot: TimeSlot []) => void; 
}>({
  isOpen: false,
  day: "",
  timeSlot: [],
  week: null,
  onSave: () => {},
});
  const [errorSummary, setErrorSummary] = useState<EnhancedErrorSummary>({
    totalErrors: 0,
    missingSchedules: 0,
    invalidPercentages: 0,
    lunchTimeViolations: 0,
    percentageSumIssues: 0,
    errorDetails: [],
    detailedErrors: [],
  });

  const [currentTimeSlots, setCurrentTimeSlots] = useState<TimeSlot[]>([]);


  const labels = useMemo(
    () => ({
      ...DEFAULT_LABELS,
      ...labelsProp,
    }),
    [labelsProp]
  );

  const getTextLabel = useCallback(
    (key: LabelKeys, fallback?: string) => {
      return getLabel(labels, key, fallback);
    },
    [labels]
  );

  const DAYS = useMemo(() => getDaysAbbreviated(), []);
  const FULL_DAYS = useMemo(() => getFullDays(), []);

  // Enhanced day slices with tempId
  const enhancedDaySlices = useMemo(
    () =>
      daySlicesProp.map((slice) => ({
        ...slice,
        tempId: `${slice.id}-${slice.rank}`,
      })),
    [daySlicesProp]
  );

  const parseClosingDays = useCallback(
    (closingDaysInput: ClosingDaysProps[]): string[] => {
      if (!closingDaysInput || !Array.isArray(closingDaysInput)) {
        return [];
      }

      return closingDaysInput
        .map((item) => {
          if (item && typeof item.Value === "number") {
            const englishDayName = WEEKDAY_CODES[item.Value];
            if (englishDayName) {
              return getLocalizedDayName(englishDayName);
            }
          }
          return "";
        })
        .filter((day) => day !== "");
    },
    []
  );

  const operationalDays = useMemo(() => {
    const closingDays = parseClosingDays(closingDaysProp || []);
    const localizedFullDays = getFullDays();

    return localizedFullDays.map(
      (localizedDay) => !closingDays.includes(localizedDay)
    );
  }, [closingDaysProp, parseClosingDays]);

  const [prevOperationalDays, setPrevOperationalDays] =
    useState<boolean[]>(operationalDays);

  // Map raw time slots
  const mapRawTimeSlots = useCallback(
    (slots: TimeSlot[]) => {
      if (!Array.isArray(slots) || slots.length === 0) return [];

      const newCurrentDayslice = new Map<string, number>();
      (enhancedDaySlices || []).forEach((dayslice) => {
        if (dayslice?.id) {
          newCurrentDayslice.set(dayslice.id.toLowerCase(), dayslice.rank);
        }
      });

      return slots.map((slot) => {
        const normalizedId = slot.DaySliceId?.toLowerCase() ?? "";
        const rank = newCurrentDayslice.get(normalizedId) ?? 0;

        return {
          ...slot,
          DaySliceRank: rank,
          day: getLocalizedDayName(
            WEEKDAY_CODES[slot.ava_weekdayscodes?.[0]?.Value] || "Monday"
          ),
          ava_weekdayscodes: slot.ava_weekdayscodes || [],
          IsUpdated: slot.IsUpdated || false,
          IsDeleted: slot.IsDeleted || false,
          IsCreated: slot.IsCreated || false,
          TempId: "",
        };
      });
    },
    [enhancedDaySlices]
  );

  // ============================================
  // INITIALIZE currentTimeSlots from rawTimeSlotsProp
  // ============================================
  useEffect(() => {
    if (!isDirty) {
      const mappedSlots = mapRawTimeSlots(rawTimeSlotsProp);
      setCurrentTimeSlots(mappedSlots);
    }
  }, [rawTimeSlotsProp, isDirty, mapRawTimeSlots]);


 
  const getContextName = useCallback(
    (weekId: string | null): string => {
      const week = weeksProp.find((d) => d.id === weekId);
        return week?.name || "Unknown Week";
    },
    [ weeksProp]
  );

  // Handle operational days changes
  useEffect(() => {
    const hasChanged = operationalDays.some(
      (isOp, index) => isOp !== prevOperationalDays[index]
    );

    if (hasChanged) {
      let updatedTimeSlots = [...currentTimeSlots];
      let hasUpdates = false;

      operationalDays.forEach((isOperational, dayIndex) => {
        const localizedDayName = FULL_DAYS[dayIndex];
        const wasOperational = prevOperationalDays[dayIndex];

        if (wasOperational && !isOperational) {
          updatedTimeSlots = updatedTimeSlots.map((slot) => {
            if (slot.day === localizedDayName && !slot.IsDeleted) {
              hasUpdates = true;
              return {
                ...slot,
                IsDeleted: true,
                IsUpdated: true,
              };
            }
            return slot;
          });
        } else if (!wasOperational && isOperational) {
          updatedTimeSlots = updatedTimeSlots.map((slot) => {
            if (slot.day === localizedDayName && slot.IsDeleted) {
              hasUpdates = true;
              return {
                ...slot,
                IsDeleted: false,
                IsUpdated: true,
              };
            }
            return slot;
          });
        }
      });

      if (hasUpdates) {
        setIsDirty(true);
        setCurrentTimeSlots(updatedTimeSlots);
        onTimeSlotsChange(updatedTimeSlots);
      }

      setPrevOperationalDays(operationalDays);
    }
  }, [
    operationalDays,
    prevOperationalDays,
    currentTimeSlots,
    onTimeSlotsChange,
    FULL_DAYS,
  ]);

  const handleBulkSave = useCallback(
    (newTimeSlots: TimeSlot[]) => {
      setIsDirty(true);
      const finalTimeSlots = [...currentTimeSlots, ...newTimeSlots];
      setCurrentTimeSlots(finalTimeSlots);
      onTimeSlotsChange(finalTimeSlots);
    },
    [currentTimeSlots, onTimeSlotsChange]
  );

  const getFilteredSlots = useCallback(
    (slots: TimeSlot[]): TimeSlot[] => {
      const operationalSlots = slots.filter((slot) => {
        const dayIndex = FULL_DAYS.indexOf(slot.day);
        return dayIndex !== -1 && operationalDays[dayIndex];
      });

       return operationalSlots.filter((slot) => slot.weekID != null);
    },
    [operationalDays, FULL_DAYS]
  );

  // Reset effect
  useEffect(() => {
    if (resetTrigger && resetTrigger !== lastResetTrigger) {
      console.log("Reset trigger detected, resetting time slots...");

      const resetSlots = mapRawTimeSlots(rawTimeSlotsProp);
      setCurrentTimeSlots(resetSlots);
      setIsDirty(false);
      setContainsErrors(false);
      setErrorSummary({
        totalErrors: 0,
        missingSchedules: 0,
        invalidPercentages: 0,
        lunchTimeViolations: 0,
        percentageSumIssues: 0,
        errorDetails: [],
        detailedErrors: [],
      });

      setLastResetTrigger(resetTrigger);
      onTimeSlotsChange?.(resetSlots);
      notifyOutputChanged({ isDirty: false, containsErrors: false });
    }
  }, [resetTrigger, lastResetTrigger, mapRawTimeSlots, rawTimeSlotsProp, onTimeSlotsChange, notifyOutputChanged]);

  // Enhanced error checking function
  const checkForErrors = useCallback((): {
    hasErrors: boolean;
    summary: EnhancedErrorSummary;
  } => {
    const activeSlots = currentTimeSlots.filter((slot) => !slot.IsDeleted);
    const filteredSlots = getFilteredSlots(activeSlots);

    let missingSchedules = 0;
    let invalidPercentages = 0;
    let lunchTimeViolations = 0;
    let percentageSumIssues = 0;
    let emptyDaySlots = 0;
    const errorDetails: string[] = [];
    const detailedErrors: DetailedErrorInfo[] = [];

    const contextGroups = new Map<
      string,
      { slots: TimeSlot[]; contextInfo: any }
    >();

   
    weeksProp.forEach((department) => {
      operationalDays.forEach((isOperational, dayIndex) => {
        if (isOperational) {
          const localizedDayName = FULL_DAYS[dayIndex];
          const key = `${department.id}-${localizedDayName}`;
          const daySlots = filteredSlots.filter(
            (slot) =>
              slot.weekID === department.id &&
              slot.day === localizedDayName
          );
          contextGroups.set(key, {
            slots: daySlots,
            contextInfo: {
              contextId: key,
              contextName: getContextName(department.id),
              day: localizedDayName,
              departmentId: department.id,
              skillId: null,
            },
          });
        }
      });
    });
    

    contextGroups.forEach(({ slots, contextInfo }) => {
      if (slots.length === 0) {
        emptyDaySlots++;
        const errorMessage = getTextLabel(LabelKeys.NO_TIME_SLOTS_DEFINED);
        errorDetails.push(
          `Context ${contextInfo.contextName} on ${contextInfo.day}: ${errorMessage}`
        );

        detailedErrors.push({
          contextId: contextInfo.contextId,
          contextName: contextInfo.contextName,
          day: contextInfo.day,
          errorType: getTextLabel(LabelKeys.EMPTY_SLOTS),
          errorMessage,
          currentValue: 0,
          expectedValue: "> 0",
        });
      } 
      // else {
      //   if (!isPercentageSumValid(slots)) {
      //     percentageSumIssues++;
      //     const sum = slots.reduce(
      //       (total, slot) => total + slot.ava_assignmentratio,
      //       0
      //     );
      //     const errorMessage = `${getTextLabel(
      //       LabelKeys.INVALID_PERCENTAGE_SUM_MSG
      //     )} (${sum}%)`;
      //     errorDetails.push(
      //       `Context ${contextInfo.contextName} on ${contextInfo.day}: ${errorMessage}`
      //     );

      //     detailedErrors.push({
      //       contextId: contextInfo.contextId,
      //       contextName: contextInfo.contextName,
      //       day: contextInfo.day,
      //       errorType: getTextLabel(LabelKeys.INVALID_PERCENTAGE),
      //       errorMessage,
      //       currentValue: sum,
      //       expectedValue: 100,
      //     });
      //   }
      // }
    });

    filteredSlots.forEach((slot) => {
      const contextName = getContextName(slot.weekID);

      if (!slot.ava_specificscheduleReferentialId) {
        missingSchedules++;
        const errorMessage = getTextLabel(LabelKeys.MISSING_SCHEDULE_MSG);
        errorDetails.push(
          `Slot ${slot.id} in ${contextName} on ${slot.day}: ${errorMessage}`
        );

        detailedErrors.push({
          contextId: `${slot.weekID || "store"}-${slot.day}`,
          contextName,
          day: slot.day,
          errorType: getTextLabel(LabelKeys.MISSING_SCHEDULE),
          errorMessage,
          slotId: slot.id || slot.TempId,
          currentValue: null,
          expectedValue: "Valid schedule ID",
        });
      }


      if (
         
        !isLunchTimeValid(
          slot.ava_specificscheduleReferentialId,
          slot.DaySliceId,
          slot.DaySliceRank,
          enhancedDaySlices,
          lunchTimesProp,
          specificSchedulesProp
        )
      ) {
        lunchTimeViolations++;
        const errorMessage = getTextLabel(LabelKeys.LUNCH_TIME_FAILED_MSG);
        errorDetails.push(
          `Slot ${slot.id} in ${contextName} on ${slot.day}: ${errorMessage}`
        );

        detailedErrors.push({
          contextId: `${slot.weekID || "store"}-${slot.day}`,
          contextName,
          day: slot.day,
          errorType: getTextLabel(LabelKeys.LUNCH_TIME_VIOLATION),
          errorMessage,
          slotId: slot.id || slot.TempId,
          currentValue: "Invalid lunch time configuration",
          expectedValue: "Valid lunch time configuration",
        });
      }
    });

    const totalErrors =
      missingSchedules +
      invalidPercentages +
      lunchTimeViolations +
      percentageSumIssues +
      emptyDaySlots;

    return {
      hasErrors: totalErrors > 0,
      summary: {
        totalErrors,
        missingSchedules,
        invalidPercentages,
        lunchTimeViolations,
        percentageSumIssues,
        errorDetails,
        detailedErrors,
      },
    };
  }, [
    currentTimeSlots,
    
    enhancedDaySlices,
    lunchTimesProp,
    specificSchedulesProp,
    getFilteredSlots,
    operationalDays,
    weeksProp,
    getContextName,
    getTextLabel,
    FULL_DAYS,
  ]);

  // Error checking effect
  useEffect(() => {
    const { hasErrors, summary } = checkForErrors();
    setContainsErrors(hasErrors);
    setErrorSummary(summary);
  }, [checkForErrors]);

  // Notification effect
  useEffect(() => {
    const errorDetailsJson = JSON.stringify(errorSummary.detailedErrors);
    notifyOutputChanged({
      isDirty,
      containsErrors,
      ErrorDetails: errorDetailsJson,
    });
  }, [isDirty, containsErrors, errorSummary.detailedErrors, notifyOutputChanged]);

  const getDayStatus = useCallback(
    (depId: string, dayIndex: number): "gray" | "green" | "red" => {
      const localizedDayName = FULL_DAYS[dayIndex];
      const daySlots = currentTimeSlots.filter(
        (s) =>
          s.weekID === depId && s.day === localizedDayName && !s.IsDeleted
      );

      if (daySlots.length === 0 ) return "red";
      if(!daySlots.some((s) => s.isWorking))  return "gray";
      const percentageValid = true; // isPercentageSumValid(daySlots);
      const lunchValid =
        daySlots.every((s) =>
          isLunchTimeValid(
            s.ava_specificscheduleReferentialId,
            s.DaySliceId,
            s.DaySliceRank,
            enhancedDaySlices,
            lunchTimesProp,
            specificSchedulesProp
          )
        );

      return percentageValid && lunchValid ? "green" : "red";
    },
    [
      currentTimeSlots,
      enhancedDaySlices,
      lunchTimesProp,
      specificSchedulesProp,
    
      FULL_DAYS,
    ]
  );

  const getStoreDayStatus = useCallback(
    (dayIndex: number): "gray" | "green" | "red" => {
      const daySlots = currentTimeSlots.filter(
        (s) => s.day === FULL_DAYS[dayIndex] && !s.IsDeleted
      );

      if (daySlots.length === 0) return "red";

      const percentageValid = true; // isPercentageSumValid(daySlots);

      const lunchValid =
        daySlots.every((s) =>
          isLunchTimeValid(
            s.ava_specificscheduleReferentialId,
            s.DaySliceId,
            s.DaySliceRank,
            enhancedDaySlices,
            lunchTimesProp,
            specificSchedulesProp
          )
        );

      return percentageValid && lunchValid ? "green" : "red";
    },
    [
      currentTimeSlots,
      enhancedDaySlices,
      lunchTimesProp,
      specificSchedulesProp,
      FULL_DAYS,
    ]
  );


  const toggleDepartment = useCallback((id: string) => {
    setExpandedDepartments((prev) => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  }, []);

  const isInContext = useCallback(
    (
      slot: TimeSlot,
      week: Week | null,
      dayName: string
    ) => {
      if (slot.day !== dayName) return false;


     return week && slot.weekID === week.id;
    },
    []
  );

 const handleTimeSlotsSave = useCallback(
  (
    week: Week | null,
    dayName: string,
    newSlots: TimeSlot[]  // ✅ array of TimeSlots instead of single TimeSlot
  ) => {
    setIsDirty(true);
    


    const newSlotsMap = new Map();
    newSlots.forEach((s) => {
      const key = s?.id || s?.TempId;
      if (key) newSlotsMap.set(key, s);
    });

    const updatedTimeSlots = currentTimeSlots
      .filter((slot) => {
        const inContext = isInContext(slot, week, dayName);

        if (inContext) {
          const slotKey = slot.id || slot.TempId;
          const existsInNewSlots = newSlotsMap.has(slotKey);

          if (slot.IsCreated && !existsInNewSlots) {
            return false;
          }

          if (!slot.IsCreated && !existsInNewSlots) {
            return false;
          }
        }
        return true;
      })
      .map((slot) => {
        const inContext = isInContext(slot, week, dayName);

        if (inContext) {
          const slotKey = slot.id || slot.TempId;
          const newSlotData = newSlotsMap.get(slotKey);

          if (newSlotData) {
            return {
              ...newSlotData,
              IsUpdated: true,
              IsDeleted: newSlotData.IsDeleted,
              id: slot.id || newSlotData.id,
              TempId: slot.TempId || newSlotData.TempId,
            };
          } else if (!slot.IsCreated) {
            return {
              ...slot,
              IsDeleted: true,
              IsUpdated: true,
            };
          }
        }

        return slot;
      });

    const newSlotsToAdd = newSlots
      .filter((s) => {
        return !currentTimeSlots.some(
          (existing) =>
            (existing.id === s?.id && s?.id) ||
            (existing.TempId === s?.TempId && s?.TempId)
        );
      })
      .map((s) => ({
        ...s,
        departmentId: s?.weekID ?? week?.id ?? "",
        storeId: s?.storeId ?? storeProp?.id ?? "",
        IsUpdated: true,
        IsCreated: true,
        TempId:
          s?.TempId ||
          `slot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      }));

    const finalTimeSlots = [...updatedTimeSlots, ...newSlotsToAdd];

    setCurrentTimeSlots(finalTimeSlots);
    onTimeSlotsChange(finalTimeSlots);
  },
  [currentTimeSlots, storeProp?.id, isInContext, onTimeSlotsChange]
);

 const openTimeSlotModal = useCallback(
  (week: Week, dayIndex: number) => { // ✅ Week (non-nullable)
    const dayName = FULL_DAYS[dayIndex];

    const filtered: TimeSlot[] = currentTimeSlots.filter((slot) => {
      const matchesDay = slot.day === dayName;
      const matchesDept = slot.weekID === week.id; // ✅ no optional chaining needed
      return matchesDay && matchesDept;
    });

    setModalState({
      isOpen: true,
      day: dayName,
      week: week,
      timeSlot: filtered,
      onSave: (newSlot: TimeSlot[]) => { // ✅ receives array of TimeSlots
        handleTimeSlotsSave(week, dayName, newSlot); // ✅ passes array of slots directly
      },
    });
  },
  [currentTimeSlots, handleTimeSlotsSave, FULL_DAYS]
);


  // Rest of the component remains the same...
  return (
    <div
      className="time-slots-container"
      style={{
        padding: "24px",
        //maxWidth: "1200px",
        margin: "0 auto",
        backgroundColor: "#F5F5F5",
      }}
    >
    

      {/* Header */}
      <div
        className="header"
        style={{ display: "flex", alignItems: "center", marginBottom: "16px" }}
      >
        <div
          className="header-title"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            minWidth: "200px",
          }}
        >
          <Clock size={20} />
          <h2 className ="Title" style={{ margin: 0, fontSize: "20px", fontWeight: "600" }}>
            {getTextLabel(LabelKeys.TIME_SLOTS_TITLE)}
          </h2>
        </div>
        <div
          className="header-days"
          style={{ display: "flex", gap: "8px", alignItems: "center" }}
        >
          {DAYS.map((day, index) => (
            <div
              key={index}
              className={`header-day ${
                !operationalDays[index] ? "inactive" : ""
              }`}
              
              style={{
                width: "40px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "500",
                backgroundColor:
                  "transparent",
                color:
                  "inherit",
                borderRadius: "4px",
                cursor:
                  "default",
                opacity: !operationalDays[index] ? 0.5 : 1,
                transition: "all 0.2s",
                border:
                  "none",
              }}
            >
              {day}
            </div>
          ))}
          <div style={{ width: "40px" }}></div>
        </div>
      </div>

      {/* Departments */}
      {[...weeksProp]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((dep: Week) => (
          <div
            key={dep.id}
            className="Département"
            style={{
              marginBottom: "8px",
              border: "1px solid #e5e7eb",
              borderRadius: "13px",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              className="depColor"
              style={{
                backgroundColor: dep.HexColor,
                position: "absolute",
                height: "100%",
                width: "10px",
                left: 0,
              }}
            ></div>

            <div
              className="department-header"
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "white",
                padding: "0px 6px 0px 6px",
                height: "80px",
              }}
            >
              <div
                className="department-name"
                //style={{ minWidth: "200px", fontWeight: "600" , fontFamily : '"Open Sans", sans-serif', padding: '5px' , fontSize: '12pt'}}
              >
                {dep.name}
              </div>

              
                <div
                  className="department-days"
                  style={{ display: "flex", gap: "8px" }}
                >
                  {DAYS.map((_, i) => (
                    <DayCell
                      key={`${dep.id}-${i}`}
                      status={getDayStatus(dep.id, i)}
                      isOperational={operationalDays[i]}
                      onClick={() => openTimeSlotModal(dep, i)}
                    />
                ))}
                </div>
             

              

              <div className="department-toggle" style={{ marginLeft: "auto" }}>
                <button
                  onClick={() => toggleDepartment(dep.id)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px",
                  }}
                >
                  {expandedDepartments.has(dep.id) ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </button>
              </div>
            </div>

            
          </div>
        ))}

      <button
        className="btn-bulk"
        onClick={() => setBulkModalState({ isOpen: true })}
        style={{
          padding: "12px 24px",
          backgroundColor: "white",
          color: "#111827",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
          fontWeight: "500",
          width: "100%",
          border: "1px solid rgb(229, 231, 235)",
          display: !isEdit ? "none" : "",
        }}
      >
        {getTextLabel(LabelKeys.ADD_BULK_TIME_SLOTS)}{" "}
      </button>
       <TimeSlotModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        day={modalState.day}
        store={storeProp}
        week={modalState.week} 
        timeSlot={modalState.timeSlot}
        onSave={modalState.onSave}
        specificSchedules={specificSchedulesProp}
        daySlices={enhancedDaySlices}
        lunchTimes={lunchTimesProp}
        currentSpecificSchedules={specificSchedulesProp}
        isKeyHolder={isKeyHolder}
        isEdit={isEdit}
        labels={labels}
      />
      <BulkCreateModal
        isOpen={bulkModalState.isOpen}
        onClose={() => setBulkModalState({ isOpen: false })}
        weeks={weeksProp}
        store={storeProp}
        currentTimeSlots={currentTimeSlots}  
        specificSchedules={specificSchedulesProp}
        daySlices={enhancedDaySlices}
        onSave={handleBulkSave}
        operationalDays={operationalDays}
        lunchTimes={lunchTimesProp}
        currentSpecificSchedules={specificSchedulesProp}
        isKeyHolder={isKeyHolder}
        labels={labels}
      />
    </div>
  );
};

export default TimeSlots;
