// Optimized TimeSlotsComponent.tsx
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import TimeSlots from "./Components/TimeSlots/TimeSlots";
import {
  TimeSlotsProps,
  Week,
  Store,
  DaySlice,
  SpecificScheduleReferential,
  TimeSlot,
  //Granularity,
  ClosingDaysProps,
  DayMapping,
  Labels,
} from "./models";
import { setDayMappings } from "./Helper";

interface EnhancedIOutputs extends IOutputs {
  ErrorDetails: string;
}

// Cache structure for each input
interface InputCache<T> {
  raw: string | null;
  parsed: T;
}

// Helper to parse JSON safely
const parseJSONInput = <T>(raw: string | null, fallback: T): T => {
  try {
    if (!raw || raw === "val" || raw === "") return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error parsing JSON:", e, "Raw input:", raw);
    return fallback;
  }
};

export class ATTTimeSlotsComponent
  implements ComponentFramework.ReactControl<IInputs, EnhancedIOutputs>
{
  private notifyOutputChanged: () => void;
  private outputs: EnhancedIOutputs;
  private context: ComponentFramework.Context<IInputs>;

  // Cache for each input - stores both raw string and parsed value
  private inputCache = {
    specificSchedules: { raw: null, parsed: [] } as InputCache<
      SpecificScheduleReferential[]
    >,
    weeks: { raw: null, parsed: [] } as InputCache<Week[]>,
    stores: { raw: null, parsed: {} as Store } as InputCache<Store>,
    daySlices: { raw: null, parsed: [] } as InputCache<DaySlice[]>,
    lunchTimes: { raw: null, parsed: [] } as InputCache<any[]>,
    rawTimeSlots: { raw: null, parsed: [] } as InputCache<TimeSlot[]>,
    closingDays: { raw: null, parsed: [] } as InputCache<ClosingDaysProps[]>,
    resetTrigger: { raw: null, parsed: null } as InputCache<string | null>,
    isKeyHolder: { raw: null, parsed: false } as InputCache<boolean>,
    isEdit: { raw: null, parsed: false } as InputCache<boolean>,
    dayMappings: { raw: null, parsed: [] } as InputCache<DayMapping[]>,
    labels: { raw: null, parsed: {} } as InputCache<Labels>,
  };

  private cachedProps: TimeSlotsProps | null = null;

  constructor() {
    this.outputs = {
      isDirty: false,
      containsErrors: false,
      ErrorDetails: "",
      updatedTimeSlots: "",
      deletedTimeSlots: "",
      allTimeSlots: "",
    };
  }

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
    this.context = context;
  }

  // Helper to update cache only if raw value changed
  private updateCacheIfChanged<T>(
    cacheKey: keyof typeof this.inputCache,
    newRaw: string | null,
    fallback: T,
    parser?: (raw: string | null) => T
  ): boolean {
    const cache = this.inputCache[cacheKey] as InputCache<T>;

    // Simple string comparison - much faster than deep equality
    if (cache.raw === newRaw) {
      return false; // No change
    }

    // Value changed - update cache
    cache.raw = newRaw;
    cache.parsed = parser
      ? parser(newRaw)
      : parseJSONInput<T>(newRaw, fallback);
    return true;
  }
  private normalizeRaw = (raw: string | null): string | null => {
    if (raw === null || raw === "" || raw === "val") {
      return null;
    }
    return raw;
  };
  private updateCacheIfChangednoParse<T>(
    cacheKey: keyof typeof this.inputCache,
    newRaw: string | null
  ): boolean {
    const cache = this.inputCache[cacheKey] as InputCache<T>;
    const normalizedRaw = this.normalizeRaw(newRaw);

    // Simple string comparison - much faster than deep equality
    if (cache.raw === newRaw) {
      return false; // No change
    }

    // Value changed - update cache
    cache.raw = newRaw;

    return true;
  }

  public updateView(
    context: ComponentFramework.Context<IInputs>
  ): React.ReactElement {
    this.context = context;

    // Track if ANY input changed
    let hasAnyChange = false;

    // Check each input individually
    hasAnyChange =
      this.updateCacheIfChanged(
        "specificSchedules",
        context.parameters.specificSchedules.raw,
        []
      ) || hasAnyChange;

    
    hasAnyChange =
      this.updateCacheIfChanged(
        "weeks",
        context.parameters.weeks.raw,
        []
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged(
        "stores",
        context.parameters.stores.raw,
        {} as Store
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged(
        "daySlices",
        context.parameters.daySlices.raw,
        [],
        (raw) => {
          const slices = parseJSONInput<DaySlice[]>(raw, []);
          return slices.map((slice) => ({
            ...slice,
            tempId: `${slice.id}-${slice.rank}`,
          }));
        }
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged(
        "lunchTimes",
        context.parameters.lunchTimes.raw,
        []
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged(
        "rawTimeSlots",
        context.parameters.rawTimeSlots.raw,
        []
      ) || hasAnyChange;

    

    hasAnyChange =
      this.updateCacheIfChanged(
        "closingDays",
        context.parameters.closingDays.raw,
        []
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChangednoParse(
        "resetTrigger",
        context.parameters.resetTrigger?.raw
      ) || hasAnyChange;

    const isKeyHolderRaw =
      context.parameters.isKeyHolder?.raw != null
        ? String(context.parameters.isKeyHolder.raw)
        : null;

    hasAnyChange =
      this.updateCacheIfChanged(
        "isKeyHolder",
        isKeyHolderRaw,
        false,
        (raw) => raw === "true"
      ) || hasAnyChange;

    const isEditRaw =
      context.parameters.isEdit?.raw != null
        ? String(context.parameters.isEdit.raw)
        : null;

    hasAnyChange =
      this.updateCacheIfChanged(
        "isEdit",
        isEditRaw,
        false,
        (raw) => raw === "true"
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged(
        "dayMappings",
        context.parameters.dayMappings?.raw,
        []
      ) || hasAnyChange;

    hasAnyChange =
      this.updateCacheIfChanged("labels", context.parameters.labels?.raw, {}) ||
      hasAnyChange;

    // Only recreate props if something changed
    if (!this.cachedProps || hasAnyChange) {
      // Set day mappings from cached parsed value
      setDayMappings(this.inputCache.dayMappings.parsed);

      this.cachedProps = {
        context: context,
        notifyOutputChanged: (newOutputs: Partial<EnhancedIOutputs>) => {
          const hasChanged = Object.keys(newOutputs).some(
            (key) =>
              this.outputs[key as keyof EnhancedIOutputs] !==
              newOutputs[key as keyof EnhancedIOutputs]
          );

          if (hasChanged) {
            this.outputs = { ...this.outputs, ...newOutputs };
            this.notifyOutputChanged();
          }
        },

        onTimeSlotsChange: (allSlots: TimeSlot[]) => {
          let filteredSlots: TimeSlot[] = allSlots.filter(
                (slot) => slot.weekID != null
              );
          let extraDeletedSlots: TimeSlot[] = allSlots.filter(
            (slot) => slot.weekID == null
          );
          
          const updatedSlots = filteredSlots.filter(
            (slot) => slot.IsUpdated && !slot.IsDeleted
          );

          const deletedSlots = [
            ...filteredSlots.filter((slot) => slot.IsDeleted),
            ...extraDeletedSlots,
          ];

          const activeSlots = allSlots.filter((slot) => !slot.IsDeleted);

          const newOutputs = {
            updatedTimeSlots: JSON.stringify(updatedSlots),
            deletedTimeSlots: JSON.stringify(deletedSlots),
            allTimeSlots: JSON.stringify(activeSlots),
          };

          const hasChanged =
            this.outputs.updatedTimeSlots !== newOutputs.updatedTimeSlots ||
            this.outputs.deletedTimeSlots !== newOutputs.deletedTimeSlots ||
            this.outputs.allTimeSlots !== newOutputs.allTimeSlots;

          if (hasChanged) {
            this.outputs = { ...this.outputs, ...newOutputs };
            this.notifyOutputChanged();
          }
        },

        // Use cached parsed values
        specificSchedules: this.inputCache.specificSchedules.parsed,
        isKeyHolder: this.inputCache.isKeyHolder.parsed,
        weeks: this.inputCache.weeks.parsed,
        store: this.inputCache.stores.parsed,
        daySlices: this.inputCache.daySlices.parsed,
        lunchTimes: this.inputCache.lunchTimes.parsed,
        rawTimeSlots: this.inputCache.rawTimeSlots.parsed,
        //granularityInput: this.inputCache.granularity.parsed,
        closingDays: this.inputCache.closingDays.parsed,
        resetTrigger: this.inputCache.resetTrigger.raw,
        isEdit: this.inputCache.isEdit.parsed,
        dayMappings: this.inputCache.dayMappings.parsed,
        labels: this.inputCache.labels.parsed,
      };
    }

    return React.createElement(TimeSlots, this.cachedProps);
  }

  public getOutputs(): EnhancedIOutputs {
    return this.outputs;
  }

  public destroy(): void {
    this.cachedProps = null;
    // Clear all caches
    Object.keys(this.inputCache).forEach((key) => {
      this.inputCache[key as keyof typeof this.inputCache] = {
        raw: null,
        parsed: null,
      } as any;
    });
  }
}
