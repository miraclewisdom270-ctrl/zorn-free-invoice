import handler from "../../netlify/functions/notes.mjs";
import { adapt } from "../../netlify/lib/adapter.mjs";

export const onRequest = adapt(handler);
