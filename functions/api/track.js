import handler from "../../netlify/functions/track.mjs";
import { adapt } from "../../netlify/lib/adapter.mjs";

export const onRequest = adapt(handler);
