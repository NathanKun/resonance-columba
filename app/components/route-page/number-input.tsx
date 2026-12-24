import { TextField, TextFieldProps } from "@mui/material";
import { useEffect, useRef, useState } from "react";

type VALUE_TYPE = number | undefined;

const toFormattedString = (value: VALUE_TYPE): string => {
  if (value === undefined || value === null) {
    return "";
  }

  if (isNaN(value)) {
    return "";
  }

  return "" + value;
};

const toValue = (value: string): VALUE_TYPE => {
  if (!value) {
    return undefined;
  }

  const unformatted = Number(value);
  return unformatted;
};

const normalisedValue = (value: string): VALUE_TYPE => toValue(toFormattedString(toValue(value)));

const constrainedValue = (value: VALUE_TYPE, min: VALUE_TYPE, max: VALUE_TYPE): VALUE_TYPE => {
  if (value === undefined) {
    return undefined;
  }

  if (min !== undefined && value < min) {
    return min;
  }

  if (max !== undefined && value > max) {
    return max;
  }

  return value;
};

type Props = {
  label?: string;
  hiddenLabel?: TextFieldProps["hiddenLabel"];
  variant?: TextFieldProps["variant"];
  value: VALUE_TYPE;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  type: "integer" | "float";
  decimalPlaces?: number;
  InputProps?: TextFieldProps["InputProps"];
  inputProps?: TextFieldProps["inputProps"];
  className?: string;
  hideSpinButton?: boolean;
  setValue: (value: number, event: any) => void;
};

export default function NumberInput(props: Props) {
  const {
    type,
    value,
    variant = "outlined",
    label,
    hiddenLabel = false,
    min,
    max,
    step,
    defaultValue,
    InputProps,
    inputProps,
    setValue,
    className,
    hideSpinButton = false,
  } = { ...props };
  const decimalPlaces = props.decimalPlaces ?? 1;

  const [focused, setFocused] = useState(false);
  const [internalValue, setInternalValue] = useState(toFormattedString(value));
  const displayValue = focused ? internalValue ?? "" : toFormattedString(toValue(internalValue));

  // native <input> element, used to catch spinner-button changes that some
  // browsers do not surface through React's synthetic onChange
  const nativeInputRef = useRef<HTMLInputElement | null>(null);
  const handleNativeInputRef = (element: HTMLInputElement | null) => {
    nativeInputRef.current = element;
  };
  // whether the user has edited the draft (spinner clicks in Firefox do not focus the input)
  const draftEditedRef = useRef(false);
  // latest committed value, used by the native listeners registered on mount
  const valueRef = useRef(value);
  valueRef.current = value;

  // keep the latest callback without restarting the auto-commit timer on rerenders
  const setValueRef = useRef<(value: number, event?: any) => void>(setValue);
  setValueRef.current = setValue;

  useEffect(() => {
    // Prevent changing value via props when input is focused.
    if (!focused) {
      setInternalValue(toFormattedString(value));
    }
  }, [focused, value]);

  // sync the draft from native events: Firefox does not reliably fire input
  // events for spinner-button clicks, but the click itself still lands on the
  // input, so re-read the value on click/keyup as well
  useEffect(() => {
    const input = nativeInputRef.current;
    if (!input) {
      return;
    }

    const syncFromNativeEvent = () => {
      draftEditedRef.current = input.value !== toFormattedString(valueRef.current);
      setInternalValue(input.value);
    };
    const syncFromNativeClick = () => {
      // some browsers update the spinner value after the click event; defer the read
      const deferred = setTimeout(() => {
        if (nativeInputRef.current !== input) {
          return;
        }
        draftEditedRef.current = input.value !== toFormattedString(valueRef.current);
        setInternalValue(input.value);
      }, 0);
      return deferred;
    };
    const nativeEvents = ["input", "change", "click", "keyup"] as const;
    nativeEvents.forEach((eventName) => {
      input.addEventListener(eventName, eventName === "click" ? syncFromNativeClick : syncFromNativeEvent);
    });
    return () => {
      nativeEvents.forEach((eventName) => {
        input.removeEventListener(eventName, eventName === "click" ? syncFromNativeClick : syncFromNativeEvent);
      });
    };
  }, []);

  // auto-commit the draft once typing pauses, so the value applies without
  // requiring a blur or focus (Firefox spinner clicks do not focus the input);
  // empty or invalid drafts are left for onBlur to resolve.
  useEffect(() => {
    if (!draftEditedRef.current) {
      return;
    }

    const normalized = normalisedValue(internalValue);
    if (typeof normalized !== "number" || isNaN(normalized)) {
      return;
    }
    // Do not rewrite an unfinished draft that is still below the minimum while
    // the user is typing (e.g. typing "1" on the way to "1200" for a min=100
    // field); leave it for blur or Enter.
    if (focused && normalized < min) {
      return;
    }

    const autoCommitTimer = setTimeout(() => {
      // normalized is a valid number here, so constrain it inline (no undefined case)
      let committedValue = Math.min(max, Math.max(min, normalized));
      if (type === "integer") {
        committedValue = Math.floor(committedValue);
      } else {
        committedValue = parseFloat(committedValue.toFixed(decimalPlaces));
      }
      setInternalValue(toFormattedString(committedValue));
      setValueRef.current(committedValue);
      draftEditedRef.current = false;
    }, 600);

    return () => clearTimeout(autoCommitTimer);
  }, [internalValue, focused, min, max, type, decimalPlaces]);

  // commit the current draft: normalize, constrain and write back to the parent
  const commitDraft = (event?: any) => {
    let committedValue = constrainedValue(normalisedValue(internalValue), min, max);
    if (committedValue === undefined) {
      committedValue = defaultValue;
    }
    if (type === "integer") {
      committedValue = Math.floor(committedValue);
    } else {
      committedValue = parseFloat(committedValue.toFixed(decimalPlaces));
    }
    setInternalValue(toFormattedString(committedValue));
    setValueRef.current(committedValue);
    draftEditedRef.current = false;
  };

  // on blur, change the format to formatted number,
  // and apply constraints
  const onBlur = (event: any) => {
    setFocused(false);
    commitDraft(event);
  };

  // on focus, change the format to unformatted editable number
  const onFocus = (event: any) => {
    let value = toValue(internalValue);

    if (typeof value !== "number") {
      value = defaultValue;
    }

    setFocused(true);
    setInternalValue("" + value);
  };

  // on change, update the internal value, do not do any constraints here,
  // just let the user type in whatever they want.
  // the auto-commit effect and onBlur will handle the constraints.
  const onChange = (event: any) => {
    const newValue = event.target.value;
    draftEditedRef.current = newValue !== toFormattedString(valueRef.current);
    setInternalValue(newValue);
  };

  return (
    (<TextField
      className={`${hideSpinButton ? "hide-spin-button " : ""}${className ?? ""}`}
      type="number"
      size="small"
      variant={variant}
      label={label}
      hiddenLabel={hiddenLabel}
      value={displayValue}
      inputRef={handleNativeInputRef}
      onFocus={onFocus}
      onBlur={onBlur}
      onChange={onChange}
      slotProps={{
        input: InputProps,
        htmlInput: {
          ...inputProps,
          step,
          // pressing Enter commits the draft immediately
          onKeyDown: (event: any) => {
            inputProps?.onKeyDown?.(event);
            if (event.key === "Enter") {
              commitDraft(event);
            }
          },
        },
      }} />)
  );
}
