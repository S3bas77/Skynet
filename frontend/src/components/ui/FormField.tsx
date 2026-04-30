import React from "react";
import { useFormContext, Controller, type RegisterOptions } from "react-hook-form";
import { Input } from "./Input";

interface FormFieldProps {
  name: string;
  label?: string;
  hint?: string;
  rules?: RegisterOptions;
  /** Pass any valid <Input> props (type, placeholder, disabled, etc.) */
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">;
  /** Render a completely custom control instead of the default Input */
  render?: (props: {
    value: unknown;
    onChange: (...args: unknown[]) => void;
    onBlur: () => void;
    error: boolean;
  }) => React.ReactNode;
}

/**
 * FormField
 *
 * Wraps react-hook-form's Controller + our Input component.
 * Must be used inside a <FormProvider> (or <form> with useForm methods passed
 * down via FormProvider).
 *
 * Usage:
 *   <FormProvider {...methods}>
 *     <FormField name="email" label="Email" rules={{ required: "Required" }}
 *       inputProps={{ type: "email", placeholder: "you@example.com" }} />
 *   </FormProvider>
 */
export const FormField: React.FC<FormFieldProps> = ({
  name,
  label,
  hint,
  rules,
  inputProps = {},
  render,
}) => {
  const {
    control,
    formState: { errors },
  } = useFormContext();

  const errorMessage = errors[name]?.message as string | undefined;
  const hasError = Boolean(errorMessage);

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={name}
          className="text-sm font-medium text-gray-700"
        >
          {label}
          {rules?.required && (
            <span className="ml-1 text-red-500 select-none">*</span>
          )}
        </label>
      )}

      <Controller
        control={control}
        name={name}
        rules={rules}
        render={({ field }) =>
          render ? (
            <>
              {render({
                value: field.value,
                onChange: field.onChange,
                onBlur: field.onBlur,
                error: hasError,
              })}
            </>
          ) : (
            <Input
              id={name}
              error={hasError}
              {...inputProps}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )
        }
      />

      {hasError ? (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <svg
            className="w-3 h-3 shrink-0"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
          {errorMessage}
        </p>
      ) : hint ? (
        <p className="text-xs text-gray-400">{hint}</p>
      ) : null}
    </div>
  );
};

export default FormField;