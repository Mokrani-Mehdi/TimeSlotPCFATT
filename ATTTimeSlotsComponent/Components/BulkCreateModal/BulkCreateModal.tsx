import React, { useState, useEffect, useMemo } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import Select, { MultiValue } from "react-select";

import {
  TimeSlot,
  Week,
  Store,
  DaySlice,
  TempTimeSlot,
  SpecificScheduleReferential,
  Labels,
} from "../../models";
// @ts-ignore
import "./bulkCreateModal.css";
import {
  getFullDays, // Add this import
  getDaysAbbreviated,
  isLunchTimeValid,
  WEEKDAY_CODES,
  getLocalizedDayName, // Add this import
  getEnglishDayName,
  DEFAULT_LABELS,
  getLabel,
  LabelKeys,
  selectStyles, // Add this import if needed
} from "../../Helper";

interface BulkCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  weeks: Week[];
  store: Store;
  currentTimeSlots: TimeSlot[];

  specificSchedules: SpecificScheduleReferential[];
  isKeyHolder: boolean;
  daySlices: DaySlice[];
  operationalDays: boolean[];
  onSave: (newTimeSlots: TimeSlot[]) => void;
  lunchTimes?: any[];
  currentSpecificSchedules?: SpecificScheduleReferential[];
  labels: Labels;
}

interface BulkCreateFormData {
  selectedDepartment: string;
  selectedDays: string[];
  selectedSchedule: string;
  selectedDaySlice: string;
  assignmentRatio: number;
}

const BulkCreateModal: React.FC<BulkCreateModalProps> = ({
  isOpen,
  onClose,
  weeks,
  store,
  specificSchedules,
  daySlices,
  operationalDays,
  lunchTimes = [],
  currentSpecificSchedules = [],
  isKeyHolder,
  labels: labelsProp,
  currentTimeSlots = [],
  onSave,
}) => {
  const [formData, setFormData] = useState<BulkCreateFormData>({
    selectedDepartment: "",
    selectedDays: [],
    selectedSchedule: specificSchedules[0]?.id || "",
    selectedDaySlice: "",
    assignmentRatio: 100,
  });
  const labels = useMemo(
    () => ({
      ...DEFAULT_LABELS,
      ...labelsProp,
    }),
    [labelsProp],
  );
  const getTextLabel = (key: LabelKeys, fallback?: string) => {
    return getLabel(labels, key, fallback);
  };
  const [timeSlots, setTimeSlots] = useState<TempTimeSlot[]>([]);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const FULL_DAYS = getFullDays(); // Replace the imported FULL_DAYS with this
  const DAYS = getDaysAbbreviated(); // Add this if needed
  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        selectedDepartment: weeks[0]?.id || "",
        selectedDays: [],
        selectedSchedule: specificSchedules[0]?.id || "",
        selectedDaySlice: "",
        assignmentRatio: 100,
      });
      setValidationErrors({});
      setTimeSlots([
        {
          TempId: uuidv4(),
          ava_specificscheduleReferentialId: specificSchedules[0]?.id || "",
          ava_starttime: specificSchedules[0]?.startTime || "",
          ava_endtime: specificSchedules[0]?.endTime || "",
          DaySliceId: null,
          isWorking: true,
          DaySliceRank: null,
          isKeyHolder: false,
          storeId: store?.id || "",
          IsUpdated: true,
          IsDeleted: false,
          IsCreated: true,
        },
      ]);
    }
  }, [isOpen]);

  // Get available skills based on selected department
  const sortedWeeks = useMemo(() => {
    return [...weeks].sort((a, b) => a.name.localeCompare(b.name));
  }, [weeks]);

  const updateTimeSlot = (id: string, field: keyof TimeSlot, value: any) => {
    setTimeSlots((slots) =>
      slots.map((slot) =>
        slot.TempId === id
          ? {
              ...slot,
              [field]: value,
              IsUpdated: true,
              IsDeleted: slot.IsDeleted,
            }
          : slot,
      ),
    );
  };
  const removeTimeSlot = (id: string) => {
    setTimeSlots((slots) => {
      return slots.filter((slot) => slot.TempId !== id);
    });
  };
  const handleScheduleChange = (id: string, scheduleId: string) => {
    const schedule = specificSchedules.find((s) => s.id === scheduleId);
    if (schedule) {
      setTimeSlots((slots) =>
        slots.map((slot) =>
          slot.TempId === id
            ? {
                ...slot,
                ava_specificscheduleReferentialId: scheduleId,
                ava_starttime: schedule.startTime,
                ava_endtime: schedule.endTime,
              }
            : slot,
        ),
      );
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (formData.selectedDays.length === 0) {
      errors.days = getTextLabel(LabelKeys.DAYS_REQUIRED);
    }

    if (!formData.selectedSchedule) {
      errors.schedule = getTextLabel(LabelKeys.SCHEDULE_REQUIRED);
    }

    if (!formData.selectedDepartment) {
      errors.department = getTextLabel(LabelKeys.Week_REQUIRED);
    }

    if (formData.assignmentRatio <= 0 || formData.assignmentRatio > 100) {
      errors.ratio = getTextLabel(LabelKeys.ASSIGNMENT_RATIO_INVALID);
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const addTimeSlot = () => {
    const newSlot: TempTimeSlot = {
      TempId: uuidv4(),
      ava_specificscheduleReferentialId: specificSchedules[0]?.id || "",
      ava_starttime: specificSchedules[0]?.startTime || "",
      ava_endtime: specificSchedules[0]?.endTime || "",
      DaySliceId: null,
      isWorking: true,
      DaySliceRank: null,
      isKeyHolder: false,
      storeId: store?.id || "",
      IsUpdated: true,
      IsDeleted: false,
      IsCreated: true,
    };

    setTimeSlots((prevSlots) => [...prevSlots, newSlot]);
  };
  const handleSave = () => {
    if (!validateForm()) return;

    const newTimeSlots: TimeSlot[] = [];

    formData.selectedDays.forEach((dayName) => {
      // Skip if this week+day already has an active timeslot
      const alreadyExists = currentTimeSlots.some(
        (s) =>
          s.day === dayName &&
          s.weekID === formData.selectedDepartment &&
          !s.IsDeleted,
      );
      if (alreadyExists) return;

      const englishDayName = getEnglishDayName(dayName);
      const weekdayCode =
        Number(
          Object.keys(WEEKDAY_CODES).find(
            (key) => WEEKDAY_CODES[Number(key)] === englishDayName,
          ),
        ) || 553560000;

      timeSlots.forEach((slot) => {
        const selectedSchedule = specificSchedules.find(
          (s) => s.id === slot.ava_specificscheduleReferentialId,
        );
        newTimeSlots.push({
          TempId: uuidv4(), // fresh ID per day
          ava_specificscheduleReferentialId:
            slot.ava_specificscheduleReferentialId,
          ava_starttime: selectedSchedule?.startTime ?? "",
          ava_endtime: selectedSchedule?.endTime ?? "",
          DaySliceId: slot.DaySliceId,
          DaySliceRank: slot.DaySliceRank,
          isWorking: slot.isWorking,
          isKeyHolder: slot.isKeyHolder,
          weekID: formData.selectedDepartment,
          storeId: store?.id || "",
          day: dayName,
          ava_weekdayscodes: [{ Value: weekdayCode }],
          IsUpdated: true,
          IsDeleted: false,
          IsCreated: true,
        });
      });
    });

    onSave(newTimeSlots);
    onClose();
  };
  const updateDaySlice = (
    id: string,
    daySliceID: string | null,
    daySliceRank: number,
  ) => {
    setTimeSlots((slots) =>
      slots.map((slot) =>
        slot.TempId === id
          ? {
              ...slot,
              DaySliceId: daySliceID,
              DaySliceRank: daySliceRank,

              IsUpdated: true,
              IsDeleted: slot.IsDeleted,
            }
          : slot,
      ),
    );
  };

    const handleIsWorkingToggle = (id: string, checked: boolean) => {
    //console.log("handleIsWorkingToggle", id, checked);
    updateTimeSlot(id, "isWorking", checked);
  };


  const handleKeyHolderToggle = (id: string, checked: boolean) => {
    const slot = timeSlots.find((s) => s.TempId === id);
    if (!slot) return;

    const selectedSchedule = specificSchedules.find(
      (s) => s.id === slot.ava_specificscheduleReferentialId,
    );

    // Only allow setting to true if the schedule supports key holders
    if (
      checked &&
      (!selectedSchedule || !selectedSchedule.KeyHolderResponsability)
    ) {
      return;
    }

    updateTimeSlot(id, "isKeyHolder", checked);
  };
  const slotValidationStatus = useMemo(() => {
    const status: Record<string, { isValid: boolean; errors: string[] }> = {};
    timeSlots.forEach((slot, index) => {
      const errors: string[] = [];
      if (
        !slot.ava_specificscheduleReferentialId ||
        currentSpecificSchedules.length == 0
      ) {
        errors.push(getTextLabel(LabelKeys.SCHEDULE_REQUIRED));
      }

      if (
        !isLunchTimeValid(
          slot.ava_specificscheduleReferentialId,
          slot.DaySliceId,
          slot.DaySliceRank,

          daySlices,
          lunchTimes,
          currentSpecificSchedules,
        )
      ) {
        errors.push(getTextLabel(LabelKeys.LUNCH_TIME_CONFLICT));
      }
      status[slot.TempId] = {
        isValid: errors.length === 0,
        errors,
      };
    });
    return status;
  }, [timeSlots, daySlices, lunchTimes, currentSpecificSchedules]);

  const activeSlots = timeSlots.filter((slot) => !slot.IsDeleted);
  const selectAllOption = { value: "<SELECT_ALL>", label: "Select All" };

  const isAllSelected =
    formData.selectedDays.length ===
    FULL_DAYS.slice(0, 7).filter((_, index) => operationalDays[index]).length;

  const getDayOptions = () => [
    selectAllOption,
    ...FULL_DAYS.slice(0, 7)
      .filter((_, index) => operationalDays[index]) // Only show operational days
      .map((dayName) => ({ value: dayName, label: dayName })),
  ];

  const getDayValue = () =>
    isAllSelected
      ? [selectAllOption]
      : formData.selectedDays.map((day) => ({ value: day, label: day }));

  const handleDayChange = (
    newValue: MultiValue<{ value: string; label: string }>,
    actionMeta: any,
  ) => {
    const { action, option, removedValue } = actionMeta;

    if (action === "select-option" && option?.value === selectAllOption.value) {
      // User picked "Select All"
      const allOperationalDays = FULL_DAYS.slice(0, 7).filter(
        (_, index) => operationalDays[index],
      );
      setFormData((prev) => ({ ...prev, selectedDays: allOperationalDays }));
    } else if (
      (action === "deselect-option" &&
        option?.value === selectAllOption.value) ||
      (action === "remove-value" &&
        removedValue?.value === selectAllOption.value)
    ) {
      // User deselected "Select All"
      setFormData((prev) => ({ ...prev, selectedDays: [] }));
    } else if (action === "select-option" && isAllSelected) {
      // If "Select All" was active but user selects another individual day
      // Just keep all operational days (do nothing since all are already selected)
      const allOperationalDays = FULL_DAYS.slice(0, 7).filter(
        (_, index) => operationalDays[index],
      );
      setFormData((prev) => ({ ...prev, selectedDays: allOperationalDays }));
    } else if (action === "deselect-option" && isAllSelected) {
      // If "Select All" was active but user deselects one day → remove only that
      const filtered = FULL_DAYS.slice(0, 7)
        .filter((_, index) => operationalDays[index])
        .filter((d) => d !== option?.value);
      setFormData((prev) => ({ ...prev, selectedDays: filtered }));
    } else {
      // Normal behavior - filter out SELECT_ALL option from the values
      const values = newValue
        ? newValue
            .filter((opt) => opt.value !== selectAllOption.value) // Remove SELECT_ALL from actual values
            .map((opt) => opt.value)
        : [];
      setFormData((prev) => ({ ...prev, selectedDays: values }));
    }
  };
  if (!isOpen) return null;

  return (
    <div className="TS-modal-overlay" /*onClick={handleOverlayClick}*/>
      <div className="TS-modal-content">
        <div className="TS-modal-header">
          <div className="TS-modal-title-container">
            <h3 className="TS-modal-title">
              {getTextLabel(LabelKeys.BULK_CREATE_TIME_SLOTS)}
            </h3>
            <p className="TS-modal-subtitle">
              {getTextLabel(LabelKeys.CREATE_TIME_SLOTS_FOR_Week)}
            </p>
          </div>
          <button
            className="TS-modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={24} />
          </button>
        </div>

        <div className="TS-bulk-form-container">
          <div className="selectGroup">
            {
              <div className="TS-form-group">
                <label className="TS-form-label">
                  {getTextLabel(LabelKeys.GRANULARITY_Week)} *
                </label>
                <Select
                  value={
                    formData.selectedDepartment
                      ? {
                          value: formData.selectedDepartment,
                          label:
                            sortedWeeks.find(
                              (d) => d.id === formData.selectedDepartment,
                            )?.name || "",
                        }
                      : null
                  }
                  onChange={(selectedOption) =>
                    setFormData((prev) => ({
                      ...prev,
                      selectedDepartment: selectedOption
                        ? selectedOption.value
                        : "",
                      selectedSkill: null, // Reset skill when department changes
                    }))
                  }
                  options={sortedWeeks.map((week) => ({
                    value: week.id,
                    label: week.name,
                  }))}
                  placeholder={getTextLabel(LabelKeys.SELECT_Week)}
                  styles={selectStyles}
                  className={`react-select-container BTS-SelectContainter ${
                    validationErrors.department ? "TS-error" : ""
                  }`}
                  classNamePrefix="react-select"
                />
                {validationErrors.department && (
                  <span className="TS-error-message">
                    {validationErrors.department}
                  </span>
                )}
              </div>
            }

            {/* Days Selection */}
            <div className="TS-form-group">
              <label className="TS-form-label">
                {getTextLabel(LabelKeys.DAYS)} *
              </label>
              <div className="TS-days-selection-container BTS-SelectContainter">
                <Select
                  isMulti
                  options={getDayOptions()}
                  value={getDayValue()}
                  onChange={handleDayChange}
                  placeholder={getTextLabel(LabelKeys.SELECT_DAYS)}
                  className={`react-select-container  ${
                    validationErrors.days ? "TS-error" : ""
                  }`}
                  classNamePrefix="react-select"
                  hideSelectedOptions={false}
                  closeMenuOnSelect={false}
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      minHeight: "40px",
                      border: validationErrors.days
                        ? "1px solid #ef4444"
                        : "1px solid #d1d5db",
                      borderRadius: "6px",
                      boxShadow: state.isFocused
                        ? "0 0 0 3px rgba(59, 130, 246, 0.1)"
                        : "none",
                      "&:hover": {
                        borderColor: validationErrors.days
                          ? "#ef4444"
                          : "#9ca3af",
                      },
                    }),
                    multiValue: (base) => ({
                      ...base,
                      backgroundColor: "#e5e7eb",
                      borderRadius: "4px",
                    }),
                    option: (base: any, state: any) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? "#ff710c"
                        : state.isFocused
                          ? "#fff4ec"
                          : "white",
                      color: state.isSelected ? "white" : "#212529",
                      "&:hover": {
                        backgroundColor: state.isSelected
                          ? "#ff710c"
                          : "#ffe5d6",
                      },
                    }),
                    multiValueLabel: (base) => ({
                      ...base,
                      color: "#374151",
                      fontWeight: "500",
                    }),
                    multiValueRemove: (base) => ({
                      ...base,
                      "&:hover": {
                        backgroundColor: "#ef4444",
                        color: "white",
                      },
                    }),
                  }}
                />
              </div>
              {/* <div className="BTS-days-actions">
                <button
                  type="button"
                  onClick={() => {
                    const allOperationalDays = FULL_DAYS.slice(0, 7).filter(
                      (_, index) => operationalDays[index]
                    );
                    setFormData((prev) => ({
                      ...prev,
                      selectedDays: allOperationalDays,
                    }));
                  }}
                  className="TS-btn-select-all"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, selectedDays: [] }))
                  }
                  className="TS-btn-clear-all"
                >
                  Clear All
                </button>
              </div> */}
            </div>
            {validationErrors.days && (
              <span className="TS-error-message">{validationErrors.days}</span>
            )}
          </div>

          {/* Show percentage sum error if exists */}
          {activeSlots.length > 0 && validationErrors["percentage-sum"] && (
            <div className="TS-validation-summary TS-error">
              {validationErrors["percentage-sum"]}
            </div>
          )}

          <div className="TS-time-slot-list">
            {timeSlots
              .filter((slot) => !slot.IsDeleted)
              .map((slot) => {
                const slotStatus = slotValidationStatus[slot.TempId];
                const hasErrors = !slotStatus?.isValid;
                const selectedSchedule = specificSchedules.find(
                  (s) => s.id === slot.ava_specificscheduleReferentialId,
                );
                const canBeKeyHolder =
                  selectedSchedule?.KeyHolderResponsability || false;
                return (
                  <div
                    key={slot.TempId}
                    className={`TS-time-slot-row ${
                      hasErrors ? "TS-error-row" : ""
                    }  ${isKeyHolder ? "TS-with-keyholder" : ""}`}
                  >
                    <div className="TS-form-group">
                      <Select
                        value={
                          slot.ava_specificscheduleReferentialId
                            ? {
                                value: slot.ava_specificscheduleReferentialId,
                                label: `${
                                  specificSchedules.find(
                                    (s) =>
                                      s.id ===
                                      slot.ava_specificscheduleReferentialId,
                                  )?.startTime || ""
                                } - ${
                                  specificSchedules.find(
                                    (s) =>
                                      s.id ===
                                      slot.ava_specificscheduleReferentialId,
                                  )?.endTime || ""
                                }`,
                              }
                            : null
                        }
                        onChange={(selectedOption) =>
                          handleScheduleChange(
                            slot.TempId,
                            selectedOption?.value || "",
                          )
                        }
                        options={specificSchedules.map((schedule) => ({
                          value: schedule.id,
                          label: `${schedule.startTime} - ${schedule.endTime}`,
                        }))}
                        placeholder={getTextLabel(LabelKeys.SELECT_SCHEDULE)}
                        className={`react-select-container BTS-SelectContainterForm ${
                          !slot.ava_specificscheduleReferentialId
                            ? "TS-error"
                            : ""
                        }`}
                        classNamePrefix="react-select"
                        isSearchable={false}
                        menuPortalTarget={document.body}
                        styles={selectStyles}
                      />
                    </div>

                    <div className="TS-form-group">
                      <Select
                        value={
                          slot.DaySliceId
                            ? {
                                value: `${slot.DaySliceId}-${slot.DaySliceRank}`,
                                label:
                                  daySlices.find(
                                    (slice) =>
                                      slice.id === slot.DaySliceId &&
                                      slice.rank === slot.DaySliceRank,
                                  )?.name || "",
                              }
                            : null
                        }
                        onChange={(selectedOption) => {
                          const slice = daySlices.find(
                            (s) => s.tempId === selectedOption?.value,
                          );
                          updateDaySlice(
                            slot.TempId,
                            slice?.id || null,
                            slice?.rank || 0,
                          );
                        }}
                        options={[
                          {
                            value: "",
                            label: getTextLabel(LabelKeys.NO_DAY_SLICE),
                          },
                          ...daySlices.map((slice) => ({
                            value: slice.tempId,
                            label: slice.name,
                          })),
                        ]}
                        placeholder={getTextLabel(LabelKeys.SELECT_DAY_SLICE)}
                        className="react-select-container BTS-SelectContainterForm"
                        classNamePrefix="react-select"
                        isSearchable={false}
                        menuPortalTarget={document.body}
                        styles={selectStyles}
                      />
                    </div>

                    {isKeyHolder && (
                      <div className="TS-form-group TS-keyholder-group">
                        <label className="TS-keyholder-label">
                          {getTextLabel(LabelKeys.KEY_HOLDER)}
                        </label>
                        <label
                          className={`switch ${
                            !canBeKeyHolder ? "disabled" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={slot.isKeyHolder || false}
                            onChange={(e) =>
                              handleKeyHolderToggle(
                                slot.TempId,
                                e.target.checked,
                              )
                            }
                            disabled={!canBeKeyHolder}
                          />
                          <span className="slider round"></span>
                        </label>
                      </div>
                    )}
                      <div className="TS-form-group TS-keyholder-group">
                                          <label className="TS-keyholder-label">
                                            {getTextLabel(LabelKeys.IS_WORKING)}
                                          </label>
                                          <label
                                            className={`switch`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={slot.isWorking || false}
                                              onChange={(e) =>
                                                handleIsWorkingToggle(
                                                   slot.TempId,
                                                  e.target.checked,
                                                )
                                              }
                                            />
                                            <span className="slider round"></span>
                                          </label>
                                        </div>
                                    

                    <button
                      onClick={() => removeTimeSlot(slot.TempId)}
                      className="TS-remove-slot-btn"
                      title={
                        slot.IsCreated
                          ? "Delete permanently"
                          : "Mark for deletion"
                      }
                    >
                      <Trash2 size={18} />
                    </button>

                    {/* Show error messages for this specific slot, spanning across columns */}
                    {hasErrors && slotStatus?.errors && (
                      <div className="TS-slot-error-messages">
                        {slotStatus.errors.map((error, errorIndex) => (
                          <span key={errorIndex} className="TS-error-message">
                            {error}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {activeSlots.length < 1 && (
            <button onClick={addTimeSlot} className="TS-btn-add">
              <Plus size={18} />
              {getTextLabel(LabelKeys.ADD_TIME_SLOT)}
            </button>
          )}
        </div>

        <div className="TS-modal-actions">
          <button onClick={onClose} className="TS-btn TS-btn-secondary">
            {getTextLabel(LabelKeys.CANCEL)}
          </button>
          <button onClick={handleSave} className="TS-btn TS-btn-primary">
            <Plus size={18} />
            {getTextLabel(LabelKeys.SAVE)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkCreateModal;
