/** Friendly messages for sign-in and sign-up errors. Shared by the email form and the social buttons. */

export type AuthMode = "sign-in" | "sign-up";

/** Shape of `result.error` returned by the Better Auth client. */
export interface AuthClientError {
  code?: string;
  message?: string;
  status?: number;
}

export const NETWORK_ERROR = "We couldn't reach Maya. Check your internet connection and try again.";
const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";

/** Better Auth error codes (see `@better-auth/core` error codes) mapped to messages a shopper can act on. */
const CODE_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check them and try again.",
  INVALID_PASSWORD: "That email and password don't match. Check them and try again.",
  USER_NOT_FOUND: "That email and password don't match. Check them and try again.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "This account uses Google or GitHub. Use that button below to sign in.",
  USER_ALREADY_EXISTS: "An account with this email already exists. Sign in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with this email already exists. Sign in instead.",
  INVALID_EMAIL: "Enter a valid email address, like name@example.com.",
  PASSWORD_TOO_SHORT: "Your password must be at least 8 characters.",
  PASSWORD_TOO_LONG: "Your password is too long. Use 128 characters or fewer.",
  EMAIL_NOT_VERIFIED: "Please verify your email first. Check your inbox for the link.",
  FAILED_TO_CREATE_USER: "We couldn't create your account. Please try again.",
  FAILED_TO_CREATE_SESSION: "We couldn't sign you in. Please try again.",
  PROVIDER_NOT_FOUND: "This sign-in option isn't set up yet. Use email and password instead.",
};

/** Message for an error from `authClient.signIn.email`, `signUp.email` or `signIn.social`. */
export function authErrorMessage(error: AuthClientError): string {
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (error.code && CODE_MESSAGES[error.code]) return CODE_MESSAGES[error.code];
  // Request body checks, for example "[body.email] Invalid email address".
  if (error.code === "VALIDATION_ERROR") {
    const text = error.message ?? "";
    if (text.includes("body.email")) return CODE_MESSAGES.INVALID_EMAIL;
    if (text.includes("body.password")) return "Check your password and try again.";
    if (text.includes("body.name")) return "Enter your name.";
    return "Some details look wrong. Check the form and try again.";
  }
  // Thrown by the role check in `src/lib/auth.ts`.
  if (error.message === "Invalid role") return "Choose whether you're a shopper or a seller.";
  if (error.status && error.status >= 500) return GENERIC_ERROR;
  return error.message?.trim() || GENERIC_ERROR;
}

/**
 * Message for the `?error=` value Better Auth adds when a Google or GitHub sign-in fails and the
 * user is sent back to the sign-in page. Unknown values get a generic message, so the page never
 * shows text taken straight from the URL.
 */
export function oauthErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "access_denied":
      return "Sign-in was cancelled. Try again, or use email and password.";
    case "state_mismatch":
    case "state_not_found":
    case "please_restart_the_process":
    case "invalid_code":
    case "no_code":
    case "invalid_callback_request":
      return "The sign-in took too long or was interrupted. Please try again.";
    case "email_not_found":
      return "Your Google or GitHub account didn't share an email address. Make your email visible, or use email and password.";
    case "account_not_linked":
    case "unable_to_link_account":
      // Linking is allowed for everyone (see `account.accountLinking` in src/lib/auth.ts), so this only
      // happens when saving the link fails or the deployment runs older code.
      return "We couldn't connect your Google or GitHub account to Maya. Please try again.";
    case "oauth_provider_not_found":
      return "This sign-in option isn't set up yet. Use email and password instead.";
    case "unable_to_get_user_info":
      return "We couldn't read your profile from that provider. Please try again.";
    default:
      return "Sign-in with that provider failed. Please try again, or use email and password.";
  }
}

export interface AuthFields {
  name: string;
  email: string;
  password: string;
}

export type AuthFieldErrors = Partial<Record<keyof AuthFields, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks the form before it is sent, so simple mistakes get a message next to the field. */
export function validateAuthFields(fields: AuthFields, mode: AuthMode): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const name = fields.name.trim();
  const email = fields.email.trim();

  if (mode === "sign-up") {
    if (!name) errors.name = "Enter your name.";
    else if (name.length > 80) errors.name = "Use 80 characters or fewer.";
  }

  if (!email) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address, like name@example.com.";

  if (!fields.password) errors.password = "Enter your password.";
  else if (mode === "sign-up" && fields.password.length < 8) errors.password = "Use at least 8 characters.";
  else if (fields.password.length > 128) errors.password = "Use 128 characters or fewer.";

  return errors;
}
