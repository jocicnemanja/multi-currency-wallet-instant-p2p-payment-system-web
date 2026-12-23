---
name: react-hook-form
description: >
  Build performant, type-safe, accessible React forms with react-hook-form (v7+)
  and Zod validation via @hookform/resolvers/zod. Use when creating or refactoring
  forms, multi-step wizards, dynamic field arrays, schema validation, controlled UI
  library inputs, or server-side form error handling in React or Next.js.
---

# React Hook Form + Zod

## Default Stack

```bash
npm install react-hook-form zod @hookform/resolvers
```

Always pair `react-hook-form` with a Zod schema as the single source of truth for validation and TypeScript types.

## Core Rules

1. **Always pass `defaultValues` to `useForm`.**
   Missing default values break `isDirty`, `dirtyFields`, `reset()`, and controlled components.
2. **Let `zodResolver` infer input/output types when schemas transform values.**
   With Zod v4 + `@hookform/resolvers` v5+, schemas using `.default()`, `.coerce`, or `.transform()` have distinct input and output types. Either omit the generic on `useForm({ resolver: zodResolver(schema) })` or pass all three generics explicitly: `useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>(...)`. Passing a single generic causes type conflicts on transformed fields.
3. **Prefer uncontrolled `register()` for native inputs.**
   Use `register("fieldName")` for `<input>`, `<select>`, and `<textarea>`. Reserve `<Controller>` or `useController` strictly for custom/controlled UI library components (Radix, shadcn/ui, MUI, DatePickers) that do not expose a native ref/value pair.
4. **Never call top-level `watch()` for localized UI updates.**
   `watch()` re-renders the entire form component on every keystroke. Use `useWatch({ control, name })` inside an isolated child component instead.
5. **Destructure `formState` before render.**
   `formState` uses a Proxy to track subscriptions. Always destructure the exact flags you need (`const { errors, isSubmitting, isDirty } = formState;`) at the top of the component—never read `form.formState.errors` lazily inside callbacks or conditionally.
6. **Use `field.id` as the React `key` in `useFieldArray`.**
   Never use the array index (`key={index}`); it corrupts DOM state on reorder or removal. Always provide default values for every appended item.
7. **Prefer `mode: "onSubmit"` with `reValidateMode: "onChange"` (the default).**
   Avoid `mode: "onChange"` on large forms unless explicitly required—it runs full schema validation on every keystroke. Use `mode: "onTouched"` when early blur feedback is desired.

## Standard Pattern

```tsx
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const profileSchema = z.object({
  email: z.email("Enter a valid email address"),
  role: z.enum(["admin", "member"]),
  age: z.coerce.number().int().min(18, "Must be at least 18"),
});

type ProfileOutput = z.output<typeof profileSchema>;

export function ProfileForm({ onSave }: { onSave: (data: ProfileOutput) => Promise<void> }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      email: "",
      role: "member" as const,
      age: 18,
    },
  });

  const onSubmit = async (data: ProfileOutput) => {
    try {
      await onSave(data);
    } catch (err) {
      setError("root.serverError", {
        type: "server",
        message: err instanceof Error ? err.message : "Failed to save profile",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <Controller
        name="role"
        control={control}
        render={({ field, fieldState }) => (
          <div>
            <CustomSelect
              ref={field.ref}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={!!fieldState.error}
            />
            {fieldState.error && <p role="alert">{fieldState.error.message}</p>}
          </div>
        )}
      />

      {errors.root?.serverError && (
        <p role="alert">{errors.root.serverError.message}</p>
      )}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
```

## Dynamic Lists (`useFieldArray`)

```tsx
const { fields, append, remove } = useFieldArray({
  control,
  name: "items",
});

// Always key by field.id, never index
{fields.map((field, index) => (
  <div key={field.id}>
    <input {...register(`items.${index}.title`)} />
    <button type="button" onClick={() => remove(index)}>Remove</button>
  </div>
))}
```

- Pass `type="button"` on all non-submit buttons inside `<form>` to prevent accidental submissions.
- Do not stack sequential `append()`/`remove()` calls in the same tick without batching, and do not mutate `fields` directly.

## Isolating Dependent Fields (`useWatch`)

```tsx
function TotalPreview({ control }: { control: Control<OrderInput> }) {
  const quantity = useWatch({ control, name: "quantity" });
  const unitPrice = useWatch({ control, name: "unitPrice" });
  return <span>Total: {(quantity ?? 0) * (unitPrice ?? 0)}</span>;
}
```

## Async Data & Resetting

- When loading initial values asynchronously (e.g., via TanStack Query), pass them via the `values` prop on `useForm({ values: serverData })` or call `reset(serverData)` in an effect—never mutate `defaultValues` after mount.
- Use `resetOptions: { keepDirtyValues: true }` with `values` if background refetches should not overwrite unsaved user edits.

## Server & Field Error Mapping

- Map field-specific API errors with `setError("email", { type: "server", message })`.
- Map general submission errors to `setError("root.serverError", { type: "server", message })` so they clear cleanly on the next submit.

## Accessibility Checklist

- Add `noValidate` to `<form>` so browser tooltips do not clash with Zod messages.
- Pair every input with a `<label htmlFor="...">`.
- Set `aria-invalid={!!errors.field}` and `aria-describedby` pointing to the error element's `id`.
- Render error messages with `role="alert"`.
- Keep `shouldFocusError: true` (default) so the first invalid field receives focus on failed submit.

## Anti-Patterns to Avoid

- Mirroring form state into `useState` or Zustand alongside `react-hook-form`.
- Spreading `register()` onto a component that does not forward `ref`.
- Calling `setValue()` inside `useEffect` to derive computed values—compute them during render via `useWatch` instead.
- Wrapping every tiny form in `<FormProvider>` when passing `control` or `register` directly to 1-level-deep children is simpler and preserves strict typing.
- Passing `valueAsNumber: true` on inputs already handled by `z.coerce.number()` without testing empty-string (`""` -> `NaN`) behavior.
