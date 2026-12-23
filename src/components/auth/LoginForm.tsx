"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { TextInput } from "@/components/ui/inputs";
import { DEMO_CREDENTIALS, LOGIN_PARAMS, checkCredentials, navigateTo, safeNextPath, startSession } from "@/lib/auth";

/** No external changes to watch: only "server render vs. running in the browser" matters. */
const subscribeNothing = () => () => {};

interface FieldErrors {
  username?: string;
  password?: string;
}

/**
 * Demo sign-in form. Validation is inline and announced: empty fields get their own message,
 * wrong credentials a form-level alert pointing at the demo hint. The button stays enabled
 * (a disabled-until-valid button gives no feedback to keyboard and screen-reader users).
 */
export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // The server-rendered form can't sign in until React is running; until then the button is
  // disabled and the form posts nowhere useful (method="post" keeps the password out of the URL).
  const ready = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const formErrorId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors: FieldErrors = {};
    if (!username.trim()) nextErrors.username = "Enter your username.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    if (nextErrors.username || nextErrors.password) {
      setFormError(null);
      (nextErrors.username ? usernameRef : passwordRef).current?.focus();
      return;
    }
    if (!checkCredentials(username, password)) {
      setFormError("Username or password is incorrect. Use the demo credentials shown below the form.");
      usernameRef.current?.focus();
      return;
    }
    setFormError(null);
    setSubmitting(true);
    startSession();
    navigateTo(safeNextPath(new URLSearchParams(window.location.search).get(LOGIN_PARAMS.next)));
  }

  function fillDemo() {
    setUsername(DEMO_CREDENTIALS.username);
    setPassword(DEMO_CREDENTIALS.password);
    setErrors({});
    setFormError(null);
    submitRef.current?.focus();
  }

  const invalidCredentials = formError !== null;

  return (
    <div className="flex flex-col gap-6">
      <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-5" aria-describedby={formError ? formErrorId : undefined}>
        <FormField label="Username" required error={errors.username}>
          {(control) => (
            <TextInput
              {...control}
              ref={usernameRef}
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              aria-invalid={control["aria-invalid"] ?? (invalidCredentials ? true : undefined)}
              aria-describedby={[control["aria-describedby"], invalidCredentials ? formErrorId : undefined].filter(Boolean).join(" ") || undefined}
            />
          )}
        </FormField>

        <FormField label="Password" required error={errors.password}>
          {(control) => (
            <div className="relative">
              <TextInput
                {...control}
                ref={passwordRef}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-12"
                aria-invalid={control["aria-invalid"] ?? (invalidCredentials ? true : undefined)}
                aria-describedby={[control["aria-describedby"], invalidCredentials ? formErrorId : undefined].filter(Boolean).join(" ") || undefined}
              />
              <button
                type="button"
                aria-label="Show password"
                aria-pressed={showPassword}
                aria-controls={control.id}
                onClick={() => setShowPassword((shown) => !shown)}
                className="absolute top-0 right-0 inline-flex size-11 items-center justify-center rounded-btn text-on-surface-secondary hover:text-on-surface"
              >
                <Icon name={showPassword ? "visibilityOff" : "visibility"} size={20} />
              </button>
            </div>
          )}
        </FormField>

        {formError ? (
          <p id={formErrorId} role="alert" className="flex items-start gap-2 rounded-btn border border-critical-border bg-critical-bg px-3 py-2.5 text-body text-critical">
            <Icon name="error" size={20} className="mt-px shrink-0" />
            {formError}
          </p>
        ) : null}

        <Button
          ref={submitRef}
          type="submit"
          variant="primary"
          icon="login"
          disabled={!ready}
          loading={submitting}
          loadingLabel="Signing in…"
          className="w-full"
        >
          Sign in
        </Button>
      </form>

      <section aria-labelledby="demo-credentials-title" className="flex flex-col gap-3 rounded-card border border-border bg-surface-subtle p-4">
        <div className="flex items-start gap-2">
          <Icon name="info" size={20} className="mt-px shrink-0 text-primary" />
          <div className="min-w-0">
            <h2 id="demo-credentials-title" className="text-label text-on-surface">
              Demo credentials
            </h2>
            <p className="text-body text-on-surface-secondary">Sign in as the Shift Supervisor with:</p>
          </div>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pl-7">
          <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Username</dt>
          <dd className="font-mono text-mono break-all text-on-surface">{DEMO_CREDENTIALS.username}</dd>
          <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Password</dt>
          <dd className="font-mono text-mono break-all text-on-surface">{DEMO_CREDENTIALS.password}</dd>
        </dl>
        <Button size="sm" onClick={fillDemo} disabled={!ready} className="self-start sm:ml-7">
          Fill in demo credentials
        </Button>
      </section>
    </div>
  );
}
