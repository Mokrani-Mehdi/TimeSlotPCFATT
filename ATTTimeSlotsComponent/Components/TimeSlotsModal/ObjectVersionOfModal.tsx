// import React, { useEffect, useMemo, useState } from "react";
// import Select from "react-select";

// import { X, Trash2, Plus } from "lucide-react";
// import { Labels, TimeSlot, TimeSlotModalProps } from "../../models";
// import {
//   DEFAULT_LABELS,
//   LabelKeys,
//   WEEKDAY_CODES,
//   getEnglishDayName,
//   getLabel,
//   isLunchTimeValid,
//   selectStyles,
// } from "../../Helper";
// // @ts-ignore
// import "./timeSlotModal.css";
// import { v4 as uuidv4 } from "uuid";

// interface ExtendedTimeSlotModalProps extends TimeSlotModalProps {
//   isEdit: boolean;
//   labels: Labels;
// }

// const TimeSlotModal: React.FC<ExtendedTimeSlotModalProps> = ({
//   isOpen,
//   onClose,
//   day,
//   week,
//   store,
//   timeSlot: initialSlots,
//   onSave,
//   specificSchedules,
//   daySlices,
//   lunchTimes = [],
//   currentSpecificSchedules = [],
//   isKeyHolder,
//   isEdit,
//   labels: labelsProp,
// }) => {
//   const [timeSlot, setTimeSlot] = useState<TimeSlot | null>(initialSlots);
//   const [validationErrors, setValidationErrors] = useState<
//     Record<string, string>
//   >({});
//   const labels = useMemo(
//     () => ({
//       ...DEFAULT_LABELS,
//       ...labelsProp,
//     }),
//     [labelsProp],
//   );
//   const getTextLabel = (key: LabelKeys, fallback?: string) => {
//     return getLabel(labels, key, fallback);
//   };

//   useEffect(() => {
//     if (!isOpen) return;

//     if (initialSlots) {
//       setTimeSlot(initialSlots);
//     } else if (isEdit) {
//       const englishDayName = getEnglishDayName(day);
//       const weekdayCode =
//         Number(
//           Object.keys(WEEKDAY_CODES).find(
//             (key) => WEEKDAY_CODES[Number(key)] === englishDayName,
//           ),
//         ) || 553560000;

//       setTimeSlot({
//         ava_specificscheduleReferentialId: specificSchedules[0]?.id ?? null,
//         ava_starttime: specificSchedules[0]?.startTime || "",
//         ava_endtime: specificSchedules[0]?.endTime || "",
//         DaySliceId: null,
//         DaySliceRank: null,
//         isWorking: true,
//         isKeyHolder: false,
//         weekID: week?.id || "",
//         storeId: store?.id || "",
//         day,
//         ava_weekdayscodes: [{ Value: weekdayCode }],
//         IsUpdated: false,
//         IsDeleted: false,
//         IsCreated: true,
//         TempId: uuidv4(),
//       });
//     } else {
//       setTimeSlot(null);
//     }

//     setValidationErrors({});
//   }, [isOpen, initialSlots]); // eslint-disable-line react-hooks/exhaustive-deps

//   useEffect(() => {
//     if (isOpen) {
//       validateSlots();
//     }
//   }, [timeSlot, isOpen]);

//   const slotValidationStatus = useMemo(() => {
//     const status: Record<string, { isValid: boolean; errors: string[] }> = {};

//     const errors: string[] = [];

//     if (
//       !timeSlot ||
//       !timeSlot.ava_specificscheduleReferentialId ||
//       currentSpecificSchedules.length == 0
//     ) {
//       errors.push(getTextLabel(LabelKeys.SCHEDULE_REQUIRED));
//     } else if (
//       !isLunchTimeValid(
//         timeSlot.ava_specificscheduleReferentialId,
//         timeSlot.DaySliceId,
//         timeSlot.DaySliceRank,
//         daySlices,
//         lunchTimes,
//         currentSpecificSchedules,
//       )
//     ) {
//       errors.push(getTextLabel(LabelKeys.LUNCH_TIME_CONFLICT));
//     } else {
//       status[timeSlot.id ?? timeSlot.TempId] = {
//         isValid: errors.length === 0,
//         errors,
//       };
//     }

//     return status;
//   }, [timeSlot, daySlices, lunchTimes, currentSpecificSchedules, getTextLabel]);

//   const isPercentageSumValidForAllSlots = useMemo(() => {
//     return true;
//     //isPercentageSumValid(timeSlot);
//   }, [timeSlot]);

//   const addTimeSlot = () => {
//     if (!isEdit) return;

//     const englishDayName = getEnglishDayName(day);
//     console.log(timeSlot, "current time slot before adding new one");
//     const weekdayCode =
//       Number(
//         Object.keys(WEEKDAY_CODES).find(
//           (key) => WEEKDAY_CODES[Number(key)] === englishDayName,
//         ),
//       ) || 553560000;

//     const newSlot: TimeSlot = {
//       ava_specificscheduleReferentialId: specificSchedules[0]?.id || "",

//       ava_starttime: specificSchedules[0]?.startTime || "",
//       ava_endtime: specificSchedules[0]?.endTime || "",
//       DaySliceId: null,
//       isWorking: true,
//       DaySliceRank: null,
//       weekID: week?.id || "",
//       isKeyHolder: false,
//       storeId: store?.id || "",
//       day,
//       ava_weekdayscodes: [{ Value: weekdayCode }],
//       IsUpdated: true,
//       IsDeleted: false,
//       IsCreated: true,
//       TempId: uuidv4(),
//     };

//     setTimeSlot(newSlot);
//   };

//   const updateTimeSlot = (id: string, field: keyof TimeSlot, value: any) => {
//     if (!isEdit) return;

//     setTimeSlot((slot) => {
//       if (!slot || (slot.id !== id && slot.TempId !== id)) return slot;
//       return {
//         ...slot,
//         [field]: value,
//         IsUpdated: true,
//         IsDeleted: slot.IsDeleted,
//       };
//     });
//   };
//   const updateDaySlice = (
//     id: string,
//     daySliceID: string | null,
//     daySliceRank: number,
//   ) => {
//     if (!isEdit) return;

//     setTimeSlot((slot) => {
//       if (!slot || (slot.id !== id && slot.TempId !== id)) return slot;
//       return {
//         ...slot,
//         DaySliceId: daySliceID,
//         DaySliceRank: daySliceRank,

//         IsUpdated: true,
//         IsDeleted: slot.IsDeleted,
//       };
//     });
//   };
//   const handleScheduleChange = (id: string, scheduleId: string) => {
//     if (!isEdit) return;

//     const schedule = specificSchedules.find((s) => s.id === scheduleId);
//     if (schedule) {
//       setTimeSlot((slot) => {
//         if (!slot) return slot;

//         return {
//           ...slot,
//           ava_specificscheduleReferentialId: scheduleId,
//           ava_starttime: schedule.startTime,
//           ava_endtime: schedule.endTime,
//           isKeyHolder: schedule.KeyHolderResponsability
//             ? slot.isKeyHolder
//             : false,
//         };
//       });
//     }
//   };

//   const handleKeyHolderToggle = (id: string, checked: boolean) => {
//     if (!isEdit) return;

//     const slot =
//       timeSlot?.id === id || timeSlot?.TempId === id ? timeSlot : null;
//     if (!slot) return;

//     const selectedSchedule = specificSchedules.find(
//       (s) => s.id === slot.ava_specificscheduleReferentialId,
//     );

//     // Only allow setting to true if the schedule supports key holders
//     if (
//       checked &&
//       (!selectedSchedule || !selectedSchedule.KeyHolderResponsability)
//     ) {
//       return;
//     }

//     updateTimeSlot(id, "isKeyHolder", checked);
//   };
//   const handleIsWorkingToggle = (id: string, checked: boolean) => {
//     if (!isEdit) return;
//     updateTimeSlot(id, "isWorking", checked);
//   };

//   const removeTimeSlot = (id: string) => {
//     if (!isEdit) return;

//     setTimeSlot((slot) => {
//       if (slot?.IsCreated) {
//         // Remove created slots completely
//         return null;
//       } else {
//         // Mark non-created slots as deleted
//         return slot?.id === id
//           ? { ...slot, IsDeleted: true, IsUpdated: true }
//           : slot;
//       }
//     });
//   };

//   const validateSlots = (): boolean => {
//     const errors: Record<string, string> = {};
//     const activeSlot = timeSlot && !timeSlot.IsDeleted ? timeSlot : null;

//     // if (activeSlots.length > 0) {
//     //   if (!isPercentageSumValid(activeSlots)) {
//     //     errors["percentage-sum"] = getTextLabel(LabelKeys.PERCENTAGE_SUM_ERROR);
//     //   }
//     //   if (isPercentageisInvalid(activeSlots)) {
//     //     errors["percentage-sum"] = getTextLabel(
//     //       LabelKeys.PERCENTAGE_ABOVE_ZERO,
//     //     );
//     //   }
//     // }

//     let hasIndividualErrors = false;
//     if (activeSlot) {
//       const slotStatus =
//         slotValidationStatus[activeSlot?.id ?? activeSlot?.TempId];
//       if (!slotStatus?.isValid) {
//         hasIndividualErrors = true;
//       }
//     }

//     setValidationErrors(errors);
//     return Object.keys(errors).length === 0 && !hasIndividualErrors;
//   };

//   const handleSave = () => {
//     if (!isEdit) return;

//     console.log("Handle Save Clicked");
//     const activeSlot = timeSlot?.IsDeleted ? null : timeSlot;
//     if (activeSlot || validateSlots()) {
//       onSave(timeSlot);
//       onClose();
//     }
//   };

//   const activeSlot = timeSlot?.IsDeleted ? null : timeSlot;

//   const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
//     if (e.target === e.currentTarget) {
//       onClose();
//     }
//   };

//   // Custom styles for react-select with orange color scheme

//   if (!isOpen) return null;

//   return (
//     <div
//       className="TS-modal-overlay"
//       /*onClick={handleOverlayClick}*/
//     >
//       <div className="TS-modal-content">
//         <div className="TS-modal-header">
//           <div className="TS-modal-title-container">
//             <h3 className="TS-modal-title">{day}</h3>
//             <p className="TS-modal-subtitle">
//               {`${getTextLabel(LabelKeys.GRANULARITY_Week)}: ${week?.name}`}
//             </p>
//           </div>
//           <button
//             className="TS-modal-close-btn"
//             onClick={onClose}
//             aria-label="Close modal"
//           >
//             <X size={24} />
//           </button>
//         </div>

//         <div className="TS-time-slot-list">
//           {activeSlot &&
//             (() => {
//               const slotStatus =
//                 slotValidationStatus[activeSlot.id ?? activeSlot.TempId];
//               const hasErrors = !slotStatus?.isValid;
//               const selectedSchedule = specificSchedules.find(
//                 (s) => s.id === activeSlot.ava_specificscheduleReferentialId,
//               );
//               const canBeKeyHolder =
//                 selectedSchedule?.KeyHolderResponsability || false;

//               return (
//                 <div
//                   key={activeSlot.id ?? activeSlot.TempId}
//                   className={`TS-time-activeSlot-row ${
//                     hasErrors ? "TS-error-row" : ""
//                   } ${isKeyHolder ? "TS-with-keyholder" : ""}`}
//                 >
//                   <div className="TS-form-group">
//                     <Select
//                       value={
//                         activeSlot.ava_specificscheduleReferentialId
//                           ? {
//                               value:
//                                 activeSlot.ava_specificscheduleReferentialId,
//                               label: `${
//                                 specificSchedules.find(
//                                   (s) =>
//                                     s.id ===
//                                     activeSlot.ava_specificscheduleReferentialId,
//                                 )?.startTime || ""
//                               } - ${
//                                 specificSchedules.find(
//                                   (s) =>
//                                     s.id ===
//                                     activeSlot.ava_specificscheduleReferentialId,
//                                 )?.endTime || ""
//                               }`,
//                             }
//                           : null
//                       }
//                       onChange={(selectedOption) =>
//                         handleScheduleChange(
//                           activeSlot.id ?? activeSlot.TempId,
//                           selectedOption?.value || "",
//                         )
//                       }
//                       options={specificSchedules.map((schedule) => ({
//                         value: schedule.id,
//                         label: `${schedule.startTime} - ${schedule.endTime}`,
//                       }))}
//                       placeholder={getTextLabel(LabelKeys.SELECT_SCHEDULE)}
//                       className={`react-select-container BTS-SelectContainterForm ${
//                         !activeSlot.ava_specificscheduleReferentialId
//                           ? "TS-error"
//                           : ""
//                       }`}
//                       classNamePrefix="react-select"
//                       isDisabled={!isEdit}
//                       isSearchable={false}
//                       menuPortalTarget={document.body}
//                       styles={selectStyles}
//                     />
//                   </div>

//                   <div className="TS-form-group">
//                     <Select
//                       value={
//                         activeSlot.DaySliceId
//                           ? {
//                               value: `${activeSlot.DaySliceId}-${activeSlot.DaySliceRank ?? 0}`,
//                               label:
//                                 daySlices.find(
//                                   (slice) =>
//                                     slice.id === activeSlot.DaySliceId &&
//                                     slice.rank ===
//                                       (activeSlot.DaySliceRank ?? 0),
//                                 )?.name || "",
//                             }
//                           : null
//                       }
//                       onChange={(selectedOption) => {
//                         const slice = daySlices.find(
//                           (s) => s.tempId === selectedOption?.value,
//                         );
//                         updateDaySlice(
//                           activeSlot.id ?? activeSlot.TempId,
//                           slice?.id || null,
//                           slice?.rank || 0,
//                         );
//                       }}
//                       options={[
//                         {
//                           value: "",
//                           label: getTextLabel(LabelKeys.NO_DAY_SLICE),
//                         },
//                         ...daySlices.map((slice) => ({
//                           value: slice.tempId,
//                           label: slice.name,
//                         })),
//                       ]}
//                       placeholder={getTextLabel(LabelKeys.SELECT_DAY_SLICE)}
//                       className="react-select-container BTS-SelectContainterForm"
//                       classNamePrefix="react-select"
//                       isDisabled={!isEdit}
//                       isSearchable={false}
//                       menuPortalTarget={document.body}
//                       styles={selectStyles}
//                     />
//                   </div>

//                   {isKeyHolder && (
//                     <div className="TS-form-group TS-keyholder-group">
//                       <label className="TS-keyholder-label">
//                         {getTextLabel(LabelKeys.KEY_HOLDER)}
//                       </label>
//                       <label
//                         className={`switch ${
//                           !canBeKeyHolder || !isEdit ? "disabled" : ""
//                         }`}
//                       >
//                         <input
//                           type="checkbox"
//                           checked={activeSlot.isKeyHolder || false}
//                           onChange={(e) =>
//                             handleKeyHolderToggle(
//                               activeSlot.id ?? activeSlot.TempId,
//                               e.target.checked,
//                             )
//                           }
//                           disabled={!canBeKeyHolder || !isEdit}
//                         />
//                         <span className="slider round"></span>
//                       </label>
//                     </div>
//                   )}

//                   <div className="TS-form-group TS-keyholder-group">
//                     <label className="TS-keyholder-label">
//                       {getTextLabel(LabelKeys.IS_WORKING)}
//                     </label>
//                     <label className={`switch ${!isEdit ? "disabled" : ""}`}>
//                       <input
//                         type="checkbox"
//                         checked={activeSlot.isWorking || false}
//                         onChange={(e) =>
//                           handleIsWorkingToggle(
//                             activeSlot.id ?? activeSlot.TempId,
//                             e.target.checked,
//                           )
//                         }
//                         disabled={!isEdit}
//                       />
//                       <span className="slider round"></span>
//                     </label>
//                   </div>

//                   {isEdit && (
//                     <button
//                       onClick={() =>
//                         removeTimeSlot(activeSlot.id ?? activeSlot.TempId)
//                       }
//                       className="TS-remove-activeSlot-btn"
//                       title={
//                         activeSlot.IsCreated
//                           ? "Delete permanently"
//                           : "Mark for deletion"
//                       }
//                     >
//                       <Trash2 size={18} />
//                     </button>
//                   )}

//                   {/* Show error messages for this specific slot, spanning across columns */}
//                   {hasErrors && slotStatus?.errors && (
//                     <div className="TS-slot-error-messages">
//                       {slotStatus.errors.map((error, errorIndex) => (
//                         <span key={errorIndex} className="TS-error-message">
//                           {error}
//                         </span>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               );
//             })()}
//         </div>

//         {isEdit && !activeSlot && (
//           <button onClick={addTimeSlot} className="TS-btn-add">
//             <Plus size={18} />
//             {getTextLabel(LabelKeys.ADD_TIME_SLOT)}
//           </button>
//         )}

//         <div className="TS-modal-actions">
//           {isEdit && (
//             <>
//               <button onClick={onClose} className="TS-btn TS-btn-secondary">
//                 {getTextLabel(LabelKeys.CANCEL)}
//               </button>
//               <button onClick={handleSave} className="TS-btn TS-btn-primary">
//                 {getTextLabel(LabelKeys.SAVE)}
//               </button>
//             </>
//           )}
//           {!isEdit && (
//             <button onClick={onClose} className="TS-btn TS-btn-secondary">
//               {getTextLabel(LabelKeys.CLOSE)}
//             </button>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default TimeSlotModal;
