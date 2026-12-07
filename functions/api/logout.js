import handler from "../../netlify/functions/logout.mjs";
import { adapt } from "../../netlify/lib/adapter.mjs";

export const onRequest = adapt(handler);
