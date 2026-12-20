"use client";
// Amazon Cognito sign-up / sign-in (SRP) through the official AWS client library.
// Tokens live in the browser's localStorage, managed by the library; the API gets the ID token.
import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserAttribute,
  CognitoUserPool,
} from "amazon-cognito-identity-js";
import { USER_POOL_CLIENT_ID, USER_POOL_ID } from "./config";

let pool: CognitoUserPool | null = null;
function getPool() {
  pool ??= new CognitoUserPool({ UserPoolId: USER_POOL_ID, ClientId: USER_POOL_CLIENT_ID });
  return pool;
}
function userFor(email: string) {
  return new CognitoUser({ Username: email.trim().toLowerCase(), Pool: getPool() });
}

/** Cognito error codes mapped to short messages a person can act on. */
export function authMessage(err: unknown): string {
  const e = err as { code?: string; name?: string; message?: string };
  switch (e?.code ?? e?.name) {
    case "UsernameExistsException":
      return "An account with this email already exists. Sign in instead.";
    case "InvalidPasswordException":
      return "Password needs at least 10 characters with upper case, lower case, a number and a symbol.";
    case "NotAuthorizedException":
      return "Email or password is wrong.";
    case "UserNotConfirmedException":
      return "Your email is not verified yet. Enter the code we sent you.";
    case "CodeMismatchException":
      return "That code is wrong. Check the latest email and try again.";
    case "ExpiredCodeException":
      return "That code has expired. Request a new one.";
    case "LimitExceededException":
    case "TooManyRequestsException":
    case "TooManyFailedAttemptsException":
      return "Too many attempts. Wait a minute and try again.";
    case "InvalidParameterException":
      return "Check the email and password format.";
    default:
      return e?.message ?? "Something went wrong. Try again.";
  }
}

export function signUp(email: string, password: string): Promise<void> {
  const attrs = [new CognitoUserAttribute({ Name: "email", Value: email.trim().toLowerCase() })];
  return new Promise((resolve, reject) => {
    getPool().signUp(email.trim().toLowerCase(), password, attrs, [], (err) => (err ? reject(err) : resolve()));
  });
}

export function confirmSignUp(email: string, code: string): Promise<void> {
  return new Promise((resolve, reject) => {
    userFor(email).confirmRegistration(code.trim(), true, (err) => (err ? reject(err) : resolve()));
  });
}

export function resendCode(email: string): Promise<void> {
  return new Promise((resolve, reject) => {
    userFor(email).resendConfirmationCode((err) => (err ? reject(err) : resolve()));
  });
}

export function signIn(email: string, password: string): Promise<void> {
  const user = userFor(email);
  const details = new AuthenticationDetails({ Username: email.trim().toLowerCase(), Password: password });
  return new Promise((resolve, reject) => {
    user.authenticateUser(details, {
      onSuccess: () => resolve(),
      onFailure: reject,
      newPasswordRequired: () => reject(new Error("This account needs a password reset. Contact the BloomLoop coordinator.")),
      mfaRequired: () => reject(new Error("Authenticator-app sign-in is not supported on this screen yet.")),
      totpRequired: () => reject(new Error("Authenticator-app sign-in is not supported on this screen yet.")),
    });
  });
}

export function signOut() {
  getPool().getCurrentUser()?.signOut();
}

/** The current ID token, refreshed when it has expired. Null when nobody is signed in. */
export function getIdToken(): Promise<string | null> {
  const user = getPool().getCurrentUser();
  if (!user) return Promise.resolve(null);
  return new Promise((resolve) => {
    user.getSession((err: Error | null, session: { isValid(): boolean; getIdToken(): { getJwtToken(): string } } | null) => {
      if (err || !session || !session.isValid()) return resolve(null);
      resolve(session.getIdToken().getJwtToken());
    });
  });
}
