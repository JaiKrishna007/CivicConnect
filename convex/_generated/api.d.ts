/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiRouting from "../aiRouting.js";
import type * as assignments from "../assignments.js";
import type * as auth from "../auth.js";
import type * as chatbot from "../chatbot.js";
import type * as complaints from "../complaints.js";
import type * as devDepartmentAdmins from "../devDepartmentAdmins.js";
import type * as duplicateDetection from "../duplicateDetection.js";
import type * as http from "../http.js";
import type * as imageAnalysis from "../imageAnalysis.js";
import type * as notifications from "../notifications.js";
import type * as notificationsInternal from "../notificationsInternal.js";
import type * as notificationsQuery from "../notificationsQuery.js";
import type * as router from "../router.js";
import type * as sla from "../sla.js";
import type * as upvotes from "../upvotes.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aiRouting: typeof aiRouting;
  assignments: typeof assignments;
  auth: typeof auth;
  chatbot: typeof chatbot;
  complaints: typeof complaints;
  devDepartmentAdmins: typeof devDepartmentAdmins;
  duplicateDetection: typeof duplicateDetection;
  http: typeof http;
  imageAnalysis: typeof imageAnalysis;
  notifications: typeof notifications;
  notificationsInternal: typeof notificationsInternal;
  notificationsQuery: typeof notificationsQuery;
  router: typeof router;
  sla: typeof sla;
  upvotes: typeof upvotes;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
