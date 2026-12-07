import handler from "../../netlify/functions/contact.mjs";
import { adapt } from "../../netlify/lib/adapter.mjs";

export const onRequest = adapt(handler);
