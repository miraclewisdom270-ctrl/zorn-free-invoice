import handler from "../../netlify/functions/login.mjs";
import { adapt } from "../../netlify/lib/adapter.mjs";

export const onRequest = adapt(handler);
