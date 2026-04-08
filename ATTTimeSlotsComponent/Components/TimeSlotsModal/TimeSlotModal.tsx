import React, { useEffect, useMemo, useState } from "react";
import Select from "react-select";

import { X, Trash2, Plus } from "lucide-react";
import { Labels, TimeSlot, TimeSlotModalProps } from "../../models";
import {
  DEFAULT_LABELS,
  LabelKeys,
  WEEKDAY_CODES,
  getEnglishDayName,
  getLabel,
  isLunchTimeValid,
  selectStyles,
} from "../../Helper";
// @ts-ignore
import "./timeSlotModal.css";
import { v4 as uuidv4 } from "uuid";

interface ExtendedTimeSlotModalProps extends TimeSlotModalProps {
  isEdit: boolean;
  labels: Labels;
}

const TimeSlotModal: React.FC<ExtendedTimeSlotModalProps> = ({
  isOpen,
  onClose,
  day,
  week,
  store,
  timeSlot: initialSlots,
  onSave,
  specificSchedules,
  daySlices,
  lunchTimes = [],
  currentSpecificSchedules = [],
  isKeyHolder,
  isEdit,
  labels: labelsProp,
}) => {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(initialSlots);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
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

  useEffect(() => {
    if (isOpen) {
      setTimeSlots(initialSlots);
      setValidationErrors({});
    }
  }, [isOpen, initialSlots]);

  useEffect(() => {
    if (isOpen) {
      validateSlots();
    }
  }, [timeSlots, isOpen]);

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

      status[slot.id ?? slot.TempId] = {
        isValid: errors.length === 0,
        errors,
      };
    });
    return status;
  }, [
    timeSlots,
    daySlices,
    lunchTimes,
    currentSpecificSchedules,
    getTextLabel,
  ]);

  const isPercentageSumValidForAllSlots = useMemo(() => {
    return true 
    //isPercentageSumValid(timeSlots);
  }, [timeSlots]);

  const addTimeSlot = () => {
    if (!isEdit) return;
    const englishDayName = getEnglishDayName(day);

    const weekdayCode =
      Number(
        Object.keys(WEEKDAY_CODES).find(
          (key) => WEEKDAY_CODES[Number(key)] === englishDayName,
        ),
      ) || 553560000;

    const newSlot: TimeSlot = {
      ava_specificscheduleReferentialId: specificSchedules[0]?.id || "",

      ava_starttime: specificSchedules[0]?.startTime || "",
      ava_endtime: specificSchedules[0]?.endTime || "",
      DaySliceId: null,
      DaySliceRank: null,
      isWorking: true,
      weekID: week?.id || "",
      isKeyHolder: false,
      storeId: store?.id || "",
      day,
      ava_weekdayscodes: [{ Value: weekdayCode }],
      IsUpdated: true,
      IsDeleted: false,
      IsCreated: true,
      TempId: uuidv4(),
    };

    setTimeSlots((prevSlots) => [...prevSlots, newSlot]);
  };

  const updateTimeSlot = (id: string, field: keyof TimeSlot, value: any) => {
    if (!isEdit) return;

    setTimeSlots((slots) =>
      slots.map((slot) =>
        slot.id === id || slot.TempId === id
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
  const updateDaySlice = (
    id: string,
    daySliceID: string | null,
    daySliceRank: number,
  ) => {
    if (!isEdit) return;

    setTimeSlots((slots) =>
      slots.map((slot) =>
        slot.id === id || slot.TempId === id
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
  const handleScheduleChange = (id: string, scheduleId: string) => {
    if (!isEdit) return;

    const schedule = specificSchedules.find((s) => s.id === scheduleId);
    if (schedule) {
      setTimeSlots((slots) =>
        slots.map((slot) =>
          slot.id === id || slot.TempId === id
            ? {
                ...slot,
                ava_specificscheduleReferentialId: scheduleId,
                ava_starttime: schedule.startTime,
                ava_endtime: schedule.endTime,
                // Reset key holder status if the new schedule doesn't support it
                isKeyHolder: schedule.KeyHolderResponsability
                  ? slot.isKeyHolder
                  : false,
              }
            : slot,
        ),
      );
    }
  };
  const handleIsWorkingToggle = (id: string, checked: boolean) => {
    if (!isEdit) return;
    //console.log("handleIsWorkingToggle", id, checked);
    updateTimeSlot(id, "isWorking", checked);
  };


  const handleKeyHolderToggle = (id: string, checked: boolean) => {
    if (!isEdit) return;

    const slot = timeSlots.find((s) => s.id === id || s.TempId === id);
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

  const removeTimeSlot = (id: string) => {
    if (!isEdit) return;

    setTimeSlots((slots) => {
      const slotToRemove = slots.find(
        (slot) => slot.id === id || slot.TempId === id,
      );

      if (slotToRemove?.IsCreated) {
        // Remove created slots completely
        return slots.filter((slot) => slot.TempId !== id);
      } else {
        // Mark non-created slots as deleted
        return slots.map((slot) =>
          slot.id === id ? { ...slot, IsDeleted: true, IsUpdated: true } : slot,
        );
      }
    });
  };

  const validateSlots = (): boolean => {
    const errors: Record<string, string> = {};
    const activeSlots = timeSlots.filter((slot) => !slot.IsDeleted);

    // if (activeSlots.length > 0) {
    //   if (!isPercentageSumValid(activeSlots)) {
    //     errors["percentage-sum"] = getTextLabel(LabelKeys.PERCENTAGE_SUM_ERROR);
    //   }
    //   if (isPercentageisInvalid(activeSlots)) {
    //     errors["percentage-sum"] = getTextLabel(
    //       LabelKeys.PERCENTAGE_ABOVE_ZERO,
    //     );
    //   }
    // }

    let hasIndividualErrors = false;
    activeSlots.forEach((slot, index) => {
      const slotStatus = slotValidationStatus[slot.id ?? slot.TempId];
      if (!slotStatus?.isValid) {
        hasIndividualErrors = true;
      }
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0 && !hasIndividualErrors;
  };

  const handleSave = () => {
    if (!isEdit) return;

    console.log("Handle Save Clicked");
    const activeSlots = timeSlots.filter((slot) => !slot.IsDeleted);
    if (activeSlots.length === 0 || validateSlots()) {
      onSave(timeSlots);
      onClose();
    }
  };

  const activeSlots = timeSlots.filter((slot) => !slot.IsDeleted);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Custom styles for react-select with orange color scheme

  if (!isOpen) return null;

  return (
    <div
      className="TS-modal-overlay"
      /*onClick={handleOverlayClick}*/
    >
      <div className="TS-modal-content">
        <div className="TS-modal-header">
          <div className="TS-modal-title-container">
            <h3 className="TS-modal-title">{day}</h3>
            <p className="TS-modal-subtitle">
              {`${getTextLabel(LabelKeys.GRANULARITY_Week)}: ${
                week?.name
              }`}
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
              const slotStatus = slotValidationStatus[slot.id ?? slot.TempId];
              const hasErrors = !slotStatus?.isValid;
              const selectedSchedule = specificSchedules.find(
                (s) => s.id === slot.ava_specificscheduleReferentialId,
              );
              const canBeKeyHolder =
                selectedSchedule?.KeyHolderResponsability || false;

              return (
                <div
                  key={slot.id ?? slot.TempId}
                  className={`TS-time-slot-row ${
                    hasErrors ? "TS-error-row" : ""
                  } ${isKeyHolder ? "TS-with-keyholder" : ""}`}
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
                          slot.id ?? slot.TempId,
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
                      isDisabled={!isEdit}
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
                              value: `${slot.DaySliceId}-${slot.DaySliceRank ?? 0}`,
                              label:
                                daySlices.find(
                                  (slice) =>
                                    slice.id === slot.DaySliceId &&
                                    slice.rank === (slot.DaySliceRank ?? 0),
                                )?.name || "",
                            }
                          : null
                      }
                      onChange={(selectedOption) => {
                        const slice = daySlices.find(
                          (s) => s.tempId === selectedOption?.value,
                        );
                        updateDaySlice(
                          slot.id ?? slot.TempId,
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
                      isDisabled={!isEdit}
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
                          !canBeKeyHolder || !isEdit ? "disabled" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={slot.isKeyHolder || false}
                          onChange={(e) =>
                            handleKeyHolderToggle(
                              slot.id ?? slot.TempId,
                              e.target.checked,
                            )
                          }
                          disabled={!canBeKeyHolder || !isEdit}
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
                        className={`switch ${
                           !isEdit ? "disabled" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={slot.isWorking || false}
                          onChange={(e) =>
                            handleIsWorkingToggle(
                              slot.id ?? slot.TempId,
                              e.target.checked,
                            )
                          }
                          disabled={!isEdit}
                        />
                        <span className="slider round"></span>
                      </label>
                    </div>
                

                 

                  {isEdit && (
                    <button
                      onClick={() => removeTimeSlot(slot.id ?? slot.TempId)}
                      className="TS-remove-slot-btn"
                      title={
                        slot.IsCreated
                          ? "Delete permanently"
                          : "Mark for deletion"
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  )}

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

        {isEdit && activeSlots.length < 1 && (
          <button onClick={addTimeSlot} className="TS-btn-add">
            <Plus size={18} />
            {getTextLabel(LabelKeys.ADD_TIME_SLOT)}
          </button>
        )}

        <div className="TS-modal-actions">
          {isEdit && (
            <>
              <button onClick={onClose} className="TS-btn TS-btn-secondary">
                {getTextLabel(LabelKeys.CANCEL)}
              </button>
              <button onClick={handleSave} className="TS-btn TS-btn-primary">
                {getTextLabel(LabelKeys.SAVE)}
              </button>
            </>
          )}
          {!isEdit && (
            <button onClick={onClose} className="TS-btn TS-btn-secondary">
              {getTextLabel(LabelKeys.CLOSE)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TimeSlotModal;